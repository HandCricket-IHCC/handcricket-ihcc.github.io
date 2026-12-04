(function () {
  "use strict";
  var box = document.getElementById("wtcBox"), panel = document.getElementById("panel");
  if (!box || !panel) return;
  var el = window.IHCC.el, ask = window.IHCC.ask, busy = false, loaded = false, uid = 0;
  var ST = { sent: "Waiting for the other board", changes: "The other board asked for changes", with_dc: "Waiting for you", approved: "Approved", refused: "Refused", lapsed: "Lapsed", withdrawn: "Withdrawn", cancelled: "Cancelled", declined: "Declined by the other board" };
  var RES = { win: "Won", tie: "Tied", draw: "Drawn", walkover: "Walkover" };
  function sb() { return window.__ihccSb; }
  function clean(m) { return window.IHCCErr.text(m); }
  function when(t) { return t ? new Date(t).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" }) + " PKT" : ""; }
  function say(t, err) { var s = document.getElementById("status"); if (!s) return; s.textContent = t || ""; s.hidden = !t; s.className = "msg" + (err ? " err" : ""); if (t) s.focus(); }
  async function rpc(name, args) { var r = await sb().rpc(name, args || {}); if (r.error) throw r.error; return r.data; }
  function field(label, ctl) { var d = el("div", null, "fieldrow"), id = "wd" + (++uid), l = el("label", label); ctl.id = id; l.setAttribute("for", id); d.appendChild(l); d.appendChild(ctl); return d; }
  function input(max) { var i = document.createElement("input"); i.type = "text"; i.maxLength = max; i.autocomplete = "off"; return i; }
  function select(opts) { var s = document.createElement("select"); opts.forEach(function (o) { var x = el("option", o[1]); x.value = o[0]; s.appendChild(x); }); return s; }
  function btn(text, fn, cls, aria) {
    var b = el("button", text, cls || ""); b.type = "button"; if (aria) b.setAttribute("aria-label", aria);
    b.addEventListener("click", function () {
      if (busy) return; busy = true;
      Promise.resolve().then(fn).catch(function (e) { say(clean(e && e.message), true); }).then(function () { busy = false; });
    });
    return b;
  }
  function resultText(m) {
    if (!m.result) return "No result yet";
    var t = m.result === "win" ? (m.winner === m.a ? m.a_display : m.b_display) + " won" : m.result === "walkover" ? (m.winner === m.a ? m.a_display : m.b_display) + " won by walkover" : m.result === "tie" ? "Tied" : "Drawn";
    if (m.score_a || m.score_b) t += ". Scores: " + m.a_display + " " + (m.score_a || "-") + ", " + m.b_display + " " + (m.score_b || "-");
    return t;
  }
  function matchTitle(m) { return m.a_display + " and " + m.b_display + ", Test " + m.no + (m.series_name ? " of " + m.series_name : "") + ", " + when(m.ts); }
  function section(parent, title, hid) { var s = el("section", null, "card"); s.setAttribute("aria-labelledby", hid); var h = el("h3", title); h.id = hid; s.appendChild(h); parent.appendChild(s); return s; }

  /* ---------- proposals ---------- */
  function propSummary(sp) {
    var d = sp.data || {}, ul = el("ul");
    function li(a, b) { ul.appendChild(el("li", a + ": " + b)); }
    li("Series", (d.name || sp.name || "") + " (" + sp.code + ")");
    li("Group", sp.grp);
    li("Boards", sp.boards.map(function (b) { return b.display + (b.role === "proposer" ? " (proposer)" : ""); }).join(" and "));
    var ms = (d.formats && d.formats.Test) || [];
    ms.forEach(function (m, i) { li("Test " + (i + 1), m.d + " at " + m.t); });
    sp.boards.forEach(function (b) { var c = d.captains && d.captains[b.code] && d.captains[b.code].Test; li("Test captain of " + b.display, c ? (c.display_name || "") : "Not chosen"); });
    li("Officials", (d.officials || []).map(function (o) { return o.display_name; }).join(", ") || "None");
    li("Officials are", d.pay === "paid" ? "Paid. " + (d.pay_text || "") : "Volunteers");
    li("Live broadcast", d.broadcast && d.broadcast.yes ? "Yes. " + (d.broadcast.channel || "") : "No");
    li("Budget", d.budget || ""); li("Prizes", d.prizes || "");
    if (sp.sponsor) { var s = d.sponsor || {}; li("Sponsor", (s.name || "") + (s.type ? " (" + s.type + ")" : "") + ". Amount: " + (s.amount || "") + ". Use: " + (s.use || "") + ". Return: " + (s.ret || "") + ". Proof: " + (s.proof || "")); }
    li("First Test", when(sp.first_match_ts));
    return ul;
  }
  async function openProposal(item, holder) {
    var sp = await rpc("wtc_get", { p_id: item.id });
    holder.textContent = "";
    holder.appendChild(propSummary(sp));
    if (sp.status === "with_dc") {
      var note = input(400), tick = document.createElement("input"); tick.type = "checkbox";
      holder.appendChild(field("Note (needed to refuse)", note));
      var tw = el("div", null, "opt");
      if (sp.sponsor) { tick.id = "wdt" + (++uid); tw.appendChild(tick); var tl = el("label", "I have checked the sponsor details and proof."); tl.setAttribute("for", tick.id); tw.appendChild(tl); holder.appendChild(tw); }
      var p = el("p");
      p.appendChild(btn("Approve the series", async function () {
        if (!(await ask("Approve " + sp.code + "? Three matches are created and both boards are told.", "Yes, approve", "No, go back"))) return;
        await rpc("dc_wtc_decide", { p_id: sp.id, p_approve: true, p_note: note.value || null, p_sponsor_ok: sp.sponsor ? tick.checked : false });
        say("Approved: " + sp.code + "."); await load();
      }, "", "Approve the series " + sp.code));
      p.appendChild(document.createTextNode(" "));
      p.appendChild(btn("Refuse the series", async function () {
        if (!(await ask("Refuse " + sp.code + "? The reason is sent to both boards.", "Yes, refuse", "No, go back"))) return;
        await rpc("dc_wtc_decide", { p_id: sp.id, p_approve: false, p_note: note.value, p_sponsor_ok: false });
        say("Refused: " + sp.code + "."); await load();
      }, "danger", "Refuse the series " + sp.code));
      holder.appendChild(p);
    } else if (sp.status === "approved" && !(sp.matches || []).some(function (m) { return m.result; })) {
      var n2 = input(400); holder.appendChild(field("Reason to cancel this approved series", n2));
      var p2 = el("p");
      p2.appendChild(btn("Cancel this approved series", async function () {
        if (!(await ask("Cancel " + sp.code + "? It is allowed only while no match has a result.", "Yes, cancel", "No, go back"))) return;
        await rpc("dc_wtc_cancel", { p_id: sp.id, p_note: n2.value }); say("Cancelled: " + sp.code + "."); await load();
      }, "danger", "Cancel the series " + sp.code));
      holder.appendChild(p2);
    }
  }
  function renderProposals(list) {
    var s = section(box, "Series proposals", "wdPropH");
    if (!list.length) { s.appendChild(el("p", "No World Test Championship proposal has been sent yet.")); return; }
    var wait = list.filter(function (x) { return x.status === "with_dc"; }).length;
    s.appendChild(el("p", wait + (wait === 1 ? " proposal is" : " proposals are") + " waiting for you. Press Open to read one."));
    if (window.__deskNavBadge) window.__deskNavBadge("wtcH", wait ? wait + " waiting" : "");
    list.forEach(function (it, n) {
      var c = el("div", null, "card");
      var h = el("h4", it.code + ": " + it.boards + ". " + (ST[it.status] || it.status)); h.id = "wdp" + n; c.appendChild(h);
      c.appendChild(el("p", "First Test: " + when(it.first_match_ts) + (it.decision_note ? ". Note: " + it.decision_note : "") + "."));
      var holder = el("div"); holder.setAttribute("aria-live", "polite");
      var b = btn("Open", function () { return openProposal(it, holder); }, "alt", "Open " + it.code);
      c.appendChild(b); c.appendChild(holder); s.appendChild(c);
    });
  }

  /* ---------- results ---------- */
  function resultForm(m, label) {
    var c = el("div", null, "card");
    var h = el("h4", matchTitle(m)); c.appendChild(h);
    if (m.result) c.appendChild(el("p", "Entered result: " + resultText(m) + ". Entered " + when(m.entered_at) + ". Objection time ends " + when(m.objection_until) + "."));
    var res = select([["win", "One board won"], ["tie", "Tied"], ["draw", "Drawn"]]);
    var win = select([[m.a, m.a_display], [m.b, m.b_display]]);
    var sa = input(40), sbx = input(40), nt = input(400);
    c.appendChild(field("Result", res));
    var wf = field("Which board won", win); c.appendChild(wf);
    res.addEventListener("change", function () { wf.hidden = res.value !== "win"; });
    c.appendChild(field("Score of " + m.a_display + " (optional, for the record only)", sa));
    c.appendChild(field("Score of " + m.b_display + " (optional, for the record only)", sbx));
    c.appendChild(field("Note (optional)", nt));
    c.appendChild(btn(label, async function () {
      var txt = res.value === "win" ? (win.options[win.selectedIndex].text + " won") : res.value === "tie" ? "tied" : "drawn";
      if (!(await ask("Enter this result: " + txt + "? Points are added at once. Both boards get an email and have 48 hours to object.", "Yes, enter the result", "No, go back"))) return;
      await rpc("dc_wtc_enter", { p_match: m.id, p_result: res.value, p_winner: res.value === "win" ? win.value : null, p_score_a: sa.value, p_score_b: sbx.value, p_note: nt.value });
      say("The result is entered."); await load();
    }, "", label + ": " + m.a_display + " and " + m.b_display + ", Test " + m.no));
    return c;
  }
  function renderDue(w) {
    var s = section(box, "Matches waiting for a result", "wdDueH");
    if (!w.due.length) s.appendChild(el("p", "No match is waiting for a result."));
    else s.appendChild(el("p", w.due.length + (w.due.length === 1 ? " match is" : " matches are") + " past the start time and have no result."));
    w.due.forEach(function (m) { s.appendChild(resultForm(m, "Enter the result")); });
    if (w.next.length) {
      s.appendChild(el("h4", "Next matches"));
      var ul = el("ul"); w.next.forEach(function (m) { ul.appendChild(el("li", matchTitle(m))); }); s.appendChild(ul);
    }
  }
  function renderOpen(w) {
    var s = section(box, "Results still open to objection", "wdOpenH");
    if (!w.open.length) { s.appendChild(el("p", "No result is inside its 48 hours.")); return; }
    w.open.forEach(function (m) {
      var c = el("div", null, "card");
      c.appendChild(el("h4", matchTitle(m)));
      c.appendChild(el("p", "Result: " + resultText(m) + ". Open until " + when(m.objection_until) + "."));
      var open = (m.objections || []).filter(function (o) { return o.status === "open"; });
      (m.objections || []).forEach(function (o) {
        var t = o.board_display + " says the result is " + (o.claimed_result === "win" ? "a win for " + (o.claimed_winner === m.a ? m.a_display : m.b_display) : o.claimed_result) + ". Reason: " + o.note + ". Status: " + o.status + (o.decision_note ? ". Your note: " + o.decision_note : "") + ".";
        c.appendChild(el("p", t));
      });
      open.forEach(function (o) {
        var nt = input(400); c.appendChild(field("Your note (needed to reject the objection of " + o.board_display + ")", nt));
        var p = el("p");
        p.appendChild(btn("Accept the objection", async function () {
          if (!(await ask("Accept the objection of " + o.board_display + " and correct the result? Another 48 hours start.", "Yes, accept", "No, go back"))) return;
          await rpc("dc_wtc_objection_decide", { p_id: o.id, p_accept: true, p_note: nt.value }); say("The result is corrected."); await load();
        }, "", "Accept the objection of " + o.board_display));
        p.appendChild(document.createTextNode(" "));
        p.appendChild(btn("Reject the objection", async function () {
          if (!(await ask("Reject the objection of " + o.board_display + "? Your note is sent to the board.", "Yes, reject", "No, go back"))) return;
          await rpc("dc_wtc_objection_decide", { p_id: o.id, p_accept: false, p_note: nt.value }); say("The objection is rejected."); await load();
        }, "danger", "Reject the objection of " + o.board_display));
        c.appendChild(p);
      });
      if (!open.length) {
        var det = el("details"); det.appendChild(el("summary", "Change this result yourself"));
        det.appendChild(resultForm(m, "Change the result")); c.appendChild(det);
      }
      s.appendChild(c);
    });
  }

  /* ---------- walkover ---------- */
  var GROUPS = null;
  async function renderForfeit() {
    var s = section(box, "Walkover for a board that left", "wdFfH");
    s.appendChild(el("p", "If a board drops out or is disqualified, its unplayed matches against one opponent go to that opponent as a walkover win (6 points). The board that left gets 0. Do this once for each opponent. The Core Committee must confirm it."));
    var pub = await rpc("public_wtc");
    var rows = pub.table || [];
    var opts = rows.map(function (r) { return [r.board, r.display + " (Group " + r.grp + ")"]; });
    var out = select(opts), oth = select(opts), nt = input(400);
    s.appendChild(field("Board that left", out)); s.appendChild(field("Opponent who gets the walkover", oth)); s.appendChild(field("Reason (needed)", nt));
    s.appendChild(btn("Give the walkover", async function () {
      if (!(await ask("Give the walkover to " + oth.options[oth.selectedIndex].text + " against " + out.options[out.selectedIndex].text + "? Both boards are told.", "Yes, give the walkover", "No, go back"))) return;
      var r = await rpc("dc_wtc_forfeit", { p_out: out.value, p_other: oth.value, p_note: nt.value });
      say("Walkover given for " + r.matches + (r.matches === 1 ? " match." : " matches.")); await load();
    }));
  }

  async function load() {
    var keep = document.activeElement && document.activeElement.id;
    box.textContent = "";
    var data = await Promise.all([rpc("dc_wtc_list"), rpc("dc_wtc_work")]);
    var intro = el("p", "Group A and Group B each play 3 Tests against every other board of the same group. Win 6 points, tie 3, draw 2, loss 0."); box.appendChild(intro);
    renderProposals(data[0]);
    renderDue(data[1]);
    renderOpen(data[1]);
    await renderForfeit();
    loaded = true;
  }
  function tryLoad() {
    if (loaded || panel.hidden) return;
    load().catch(function (e) { box.textContent = ""; box.appendChild(el("p", "This section could not be loaded. " + clean(e && e.message))); });
  }
  new MutationObserver(tryLoad).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
  var rl = document.getElementById("wtcReload");
  if (rl) rl.addEventListener("click", function () { loaded = false; tryLoad(); });
  tryLoad();
})();
