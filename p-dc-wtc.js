(function () {
  "use strict";
  var box = document.getElementById("wtcBox"), panel = document.getElementById("panel");
  if (!box || !panel) return;
  var el = window.IHCC.el, ask = window.IHCC.ask, busy = false, loaded = false, uid = 0, S = null, partIx = 0; var autoOpen = null;
  var ST = { sent: "Waiting for the other board", changes: "The other board asked for changes", with_dc: "Waiting for you", approved: "Approved", refused: "Refused", lapsed: "Lapsed", withdrawn: "Withdrawn", cancelled: "Cancelled", declined: "Declined by the other board" };
  var PARTS = ["Waiting for me", "Series proposals", "Matches waiting for a result", "Upcoming matches", "Completed matches", "Objections", "Pairs without a series", "Walkover for a board that left"];
  function sb() { return window.__ihccSb; }
  function clean(m) { return window.IHCCErr.text(m); }
  function when(t) { return t ? new Date(t).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" }) + " PKT" : ""; }
  function say(t, err) { var s = document.getElementById("status"); if (!s) return; s.textContent = t || ""; s.hidden = !t; s.className = "msg" + (err ? " err" : ""); if (t) s.focus(); }
  async function rpc(name, args) { var r = await sb().rpc(name, args || {}); if (r.error) throw r.error; return r.data; }
  function field(label, ctl) { var d = el("div", null, "fieldrow"), id = "wd" + (++uid), l = el("label", label); ctl.id = id; l.setAttribute("for", id); d.appendChild(l); d.appendChild(ctl); return d; }
  function input(max, type) { var i = document.createElement("input"); i.type = type || "text"; if (max) i.maxLength = max; i.autocomplete = "off"; return i; }
  function select(opts) { var s = document.createElement("select"); opts.forEach(function (o) { var x = el("option", o[1]); x.value = o[0]; s.appendChild(x); }); return s; }
  function btn(text, fn, cls, aria) {
    var b = el("button", text, cls || ""); b.type = "button"; if (aria) b.setAttribute("aria-label", aria);
    b.addEventListener("click", function () { if (busy) return; busy = true; Promise.resolve().then(fn).catch(function (e) { say(clean(e && e.message), true); }).then(function () { busy = false; }); });
    return b;
  }
  function resultText(m) {
    if (!m.result) return "No result yet";
    var w = m.winner === m.a ? m.a_display : m.b_display;
    return m.result === "win" ? w + " won" : m.result === "walkover" ? w + " won by walkover" : m.result === "tie" ? "Tied" : "Drawn";
  }
  function matchTitle(m) { return m.a_display + " and " + m.b_display + ", Test " + m.no + (m.series_name ? " of " + m.series_name : "") + ", " + when(m.ts); }
  function none(parent, t) { parent.appendChild(el("p", t)); }

  /* ---------- proposals ---------- */
  function propSummary(sp) {
    var d = sp.data || {}, ul = el("ul");
    function li(a, b) { ul.appendChild(el("li", a + ": " + b)); }
    li("Series", (d.name || sp.name || "") + " (" + sp.code + ")"); li("Group", sp.grp);
    li("Boards", sp.boards.map(function (b) { return b.display + (b.role === "proposer" ? " (proposer)" : ""); }).join(" and "));
    ((d.formats && d.formats.Test) || []).forEach(function (m, i) { li("Test " + (i + 1), m.d + " at " + m.t); });
    sp.boards.forEach(function (b) { var c = d.captains && d.captains[b.code] && d.captains[b.code].Test; li("Test captain of " + b.display, c ? (c.display_name || "") : "Not chosen"); });
    li("Officials", (d.officials || []).map(function (o) { return o.display_name; }).join(", ") || "None");
    li("Officials are", d.pay === "paid" ? "Paid. " + (d.pay_text || "") : "Volunteers");
    li("Live broadcast", d.broadcast && d.broadcast.yes ? "Yes. " + (d.broadcast.channel || "") : "No");
    li("Budget", d.budget || ""); li("Prizes", d.prizes || "");
    if (sp.sponsor) { var s = d.sponsor || {}; li("Sponsor", (s.name || "") + (s.type ? " (" + s.type + ")" : "") + ". Amount: " + (s.amount || "") + ". Use: " + (s.use || "") + ". Return: " + (s.ret || "") + ". Proof: " + (s.proof || "")); }
    li("First Test", when(sp.first_match_ts));
    return ul;
  }

  async function annBlock(id) {
    var wrap = el("div"), ta = document.createElement("textarea");
    ta.readOnly = true; ta.rows = 14; ta.style.width = "100%"; ta.value = await rpc("wtc_announcement", { p_id: id });
    wrap.appendChild(el("h4", "Official announcement"));
    wrap.appendChild(el("p", "Copy this notification and send it in the Main Group, the public channel and the Match Operations group."));
    wrap.appendChild(field("Announcement text", ta));
    wrap.appendChild(btn("Copy the announcement", async function () {
      try { await navigator.clipboard.writeText(ta.value); } catch (e) { ta.focus(); ta.select(); try { document.execCommand("copy"); } catch (e2) {} }
      say("The announcement is copied.");
    }));
    return wrap;
  }
  async function openProposal(item, holder) {
    var sp = await rpc("wtc_get", { p_id: item.id });
    holder.textContent = ""; holder.appendChild(propSummary(sp));
    if (sp.status === "with_dc") {
      var note = input(400), tick = document.createElement("input"); tick.type = "checkbox";
      holder.appendChild(field("Note (needed to refuse)", note));
      if (sp.sponsor) { var tw = el("div", null, "opt"); tick.id = "wdt" + (++uid); tw.appendChild(tick); var tl = el("label", "I have checked the sponsor details and proof."); tl.setAttribute("for", tick.id); tw.appendChild(tl); holder.appendChild(tw); }
      var p = el("p");
      p.appendChild(btn("Approve the series", async function () {
        if (!(await ask("Approve " + sp.code + "? Three matches are created and both boards are told.", "Yes, approve", "No, go back"))) return;
        await rpc("dc_wtc_decide", { p_id: sp.id, p_approve: true, p_note: note.value || null, p_sponsor_ok: sp.sponsor ? tick.checked : false });
        autoOpen = sp.id; partIx = 1; say("Approved: " + sp.code + ". The official announcement is below. Copy it and send it."); await reload();
      }, "", "Approve the series " + sp.code));
      p.appendChild(document.createTextNode(" "));
      p.appendChild(btn("Refuse the series", async function () {
        if (!(await ask("Refuse " + sp.code + "? The reason is sent to both boards.", "Yes, refuse", "No, go back"))) return;
        await rpc("dc_wtc_decide", { p_id: sp.id, p_approve: false, p_note: note.value, p_sponsor_ok: false });
        say("Refused: " + sp.code + "."); await reload();
      }, "danger", "Refuse the series " + sp.code));
      holder.appendChild(p);
    } else if (sp.status === "approved" && !(sp.matches || []).some(function (m) { return m.result; })) {
      var n2 = input(400); holder.appendChild(field("Reason to cancel this approved series", n2));
      var p2 = el("p");
      p2.appendChild(btn("Cancel this approved series", async function () {
        if (!(await ask("Cancel " + sp.code + "? It is allowed only while no match has a result.", "Yes, cancel", "No, go back"))) return;
        await rpc("dc_wtc_cancel", { p_id: sp.id, p_note: n2.value }); say("Cancelled: " + sp.code + "."); await reload();
      }, "danger", "Cancel the series " + sp.code));
      holder.appendChild(p2);
    }
    if (sp.status === "approved") { try { holder.appendChild(await annBlock(sp.id)); } catch (e) { holder.appendChild(el("p", "The announcement could not be made. " + clean(e && e.message))); } }
  }
  function propCards(parent, list) {
    list.forEach(function (it) {
      var c = el("div", null, "card");
      c.appendChild(el("h4", it.code + ": " + it.boards + ". " + (ST[it.status] || it.status)));
      c.appendChild(el("p", "First Test: " + when(it.first_match_ts) + (it.decision_note ? ". Note: " + it.decision_note : "") + "."));
      var holder = el("div"); holder.setAttribute("aria-live", "polite");
      c.appendChild(btn("Open", function () { return openProposal(it, holder); }, "alt", "Open " + it.code)); c.appendChild(holder); parent.appendChild(c);
      if (autoOpen && it.id === autoOpen) { autoOpen = null; openProposal(it, holder).then(function () { var h = holder.querySelector("h4"); if (h) { h.tabIndex = -1; h.focus(); } }).catch(function (e) { say(clean(e && e.message), true); }); }
    });
  }

  /* ---------- results ---------- */
  function resultForm(m, label) {
    var c = el("div", null, "card");
    c.appendChild(el("h4", matchTitle(m)));
    if (m.result) c.appendChild(el("p", "Entered result: " + resultText(m) + ". Entered " + when(m.entered_at) + ". Objection time ends " + when(m.objection_until) + "."));
    var res = select([["win", "One board won"], ["tie", "Tied"], ["draw", "Drawn"], ["walkover", "Walkover (a board did not play)"]]);
    var win = select([[m.a, m.a_display], [m.b, m.b_display]]), nt = input(400);
    c.appendChild(field("Result", res));
    var wf = field("Which board won (for a walkover, the board that gets the walkover)", win); c.appendChild(wf);
    c.appendChild(field("Reason (needed for a walkover)", nt));
    function sync() { wf.hidden = res.value !== "win" && res.value !== "walkover"; }
    res.addEventListener("change", sync); sync();
    c.appendChild(btn(label, async function () {
      var txt = res.value === "win" ? (win.options[win.selectedIndex].text + " won") : res.value === "walkover" ? (win.options[win.selectedIndex].text + " wins by walkover") : res.value === "tie" ? "tied" : "drawn";
      if (!(await ask("Enter this result: " + txt + "? Points are added at once. Both boards get an email and have 48 hours to object.", "Yes, enter the result", "No, go back"))) return;
      await rpc("dc_wtc_enter", { p_match: m.id, p_result: res.value, p_winner: (res.value === "win" || res.value === "walkover") ? win.value : null, p_score_a: "", p_score_b: "", p_note: nt.value });
      say("The result is entered."); await reload();
    }, "", label + ": " + m.a_display + " and " + m.b_display + ", Test " + m.no));
    return c;
  }
  function reschedForm(m) {
    var d = el("details"); d.appendChild(el("summary", "Change the date or time"));
    var di = input(0, "date"), ti = input(0, "time"), nt = input(400); ti.value = "21:15";
    d.appendChild(field("New date", di)); d.appendChild(field("New time (Pakistan time)", ti)); d.appendChild(field("Reason (needed)", nt));
    d.appendChild(btn("Save the new date", async function () {
      if (!di.value) throw new Error("Choose the new date");
      if (!(await ask("Change the date of this match? Both boards are told by email.", "Yes, change it", "No, go back"))) return;
      await rpc("dc_wtc_reschedule", { p_match: m.id, p_date: di.value, p_time: ti.value, p_note: nt.value });
      say("The date is changed."); await reload();
    }, "", "Save the new date: " + m.a_display + " and " + m.b_display + ", Test " + m.no));
    return d;
  }
  function objCards(parent) {
    var any = false;
    S.work.open.forEach(function (m) {
      var open = (m.objections || []).filter(function (o) { return o.status === "open"; });
      if (!open.length) return; any = true;
      var c = el("div", null, "card"); c.appendChild(el("h4", matchTitle(m)));
      c.appendChild(el("p", "Result: " + resultText(m) + ". Open until " + when(m.objection_until) + "."));
      (m.objections || []).forEach(function (o) {
        c.appendChild(el("p", o.board_display + " says the result is " + (o.claimed_result === "win" ? "a win for " + (o.claimed_winner === m.a ? m.a_display : m.b_display) : o.claimed_result) + ". Reason: " + o.note + ". Status: " + o.status + (o.decision_note ? ". Your note: " + o.decision_note : "") + "."));
      });
      open.forEach(function (o) {
        var nt = input(400); c.appendChild(field("Your note (needed to reject the objection of " + o.board_display + ")", nt));
        var p = el("p");
        p.appendChild(btn("Accept the objection", async function () {
          if (!(await ask("Accept the objection of " + o.board_display + " and correct the result? Another 48 hours start.", "Yes, accept", "No, go back"))) return;
          await rpc("dc_wtc_objection_decide", { p_id: o.id, p_accept: true, p_note: nt.value }); say("The result is corrected."); await reload();
        }, "", "Accept the objection of " + o.board_display));
        p.appendChild(document.createTextNode(" "));
        p.appendChild(btn("Reject the objection", async function () {
          if (!(await ask("Reject the objection of " + o.board_display + "? Your note is sent to the board.", "Yes, reject", "No, go back"))) return;
          await rpc("dc_wtc_objection_decide", { p_id: o.id, p_accept: false, p_note: nt.value }); say("The objection is rejected."); await reload();
        }, "danger", "Reject the objection of " + o.board_display));
        c.appendChild(p);
      });
      parent.appendChild(c);
    });
    if (!any) none(parent, "No objection is waiting for your decision.");
  }
  function pending() {
    var o = S.work.open.filter(function (m) { return (m.objections || []).some(function (x) { return x.status === "open"; }); }).length;
    return { props: S.work.pending_proposals || 0, due: S.work.due.length, obj: o };
  }

  /* ---------- parts ---------- */
  var RENDER = [
    function (p) {
      var q = pending();
      none(p, q.props + " series waiting for your decision, " + q.due + " matches waiting for a result, " + q.obj + " objections waiting for your decision.");
      if (q.props) { p.appendChild(el("h4", "Series waiting for you")); propCards(p, S.props.filter(function (x) { return x.status === "with_dc"; })); }
      if (q.due) { p.appendChild(el("h4", "Matches waiting for a result")); S.work.due.forEach(function (m) { p.appendChild(resultForm(m, "Enter the result")); }); }
      if (q.obj) { p.appendChild(el("h4", "Objections")); objCards(p); }
    },
    function (p) { if (!S.props.length) none(p, "No World Test Championship proposal has been sent yet."); else propCards(p, S.props); },
    function (p) {
      if (!S.work.due.length) none(p, "No match is waiting for a result."); else none(p, S.work.due.length + (S.work.due.length === 1 ? " match is" : " matches are") + " past the start time and have no result.");
      S.work.due.forEach(function (m) { p.appendChild(resultForm(m, "Enter the result")); });
    },
    function (p) {
      if (!S.work.next.length) { none(p, "No match is scheduled in the future."); return; }
      S.work.next.forEach(function (m) { var c = el("div", null, "card"); c.appendChild(el("h4", matchTitle(m))); c.appendChild(reschedForm(m)); p.appendChild(c); });
    },
    function (p) {
      p.appendChild(el("h4", "Inside the 48 hours. You can still change these"));
      if (!S.work.open.length) none(p, "No result is inside its 48 hours.");
      S.work.open.forEach(function (m) {
        var openObj = (m.objections || []).some(function (x) { return x.status === "open"; });
        if (openObj) { var c = el("div", null, "card"); c.appendChild(el("h4", matchTitle(m))); c.appendChild(el("p", "Result: " + resultText(m) + ". It has an open objection. Decide it in the Objections part.")); p.appendChild(c); }
        else { var d = el("details"); d.appendChild(el("summary", matchTitle(m) + ". " + resultText(m))); d.appendChild(resultForm(m, "Change the result")); p.appendChild(d); }
      });
      p.appendChild(el("h4", "Locked. Only the Core Committee can change these"));
      if (!S.work.locked.length) none(p, "No result is locked yet."); else { var ul = el("ul"); S.work.locked.forEach(function (m) { ul.appendChild(el("li", matchTitle(m) + ". " + resultText(m) + ".")); }); p.appendChild(ul); }
    },
    function (p) { objCards(p); },
    function (p) {
      var all = S.pub.pairs || [], pairs = all.filter(function (x) { return x.status === "none"; });
      if (!pairs.length) none(p, "Every pair has a series."); else none(p, pairs.length + " pairs have no series yet. Talk to the boards that are behind.");
      ["A", "B"].forEach(function (g) {
        var l = pairs.filter(function (x) { return x.grp === g; }); if (!l.length) return;
        p.appendChild(el("h4", "Group " + g + ": " + l.length + " pairs"));
        var ul = el("ul"); l.forEach(function (x) { ul.appendChild(el("li", x.a_display + " and " + x.b_display)); }); p.appendChild(ul);
      });
      var pr = all.filter(function (x) { return x.status === "proposed"; });
      if (pr.length) { p.appendChild(el("h4", "Proposed, not yet approved")); var u2 = el("ul"); pr.forEach(function (x) { u2.appendChild(el("li", x.a_display + " and " + x.b_display + " (Group " + x.grp + ")")); }); p.appendChild(u2); }
    },
    function (p) {
      p.appendChild(el("p", "If a board drops out or is disqualified, its unplayed matches against one opponent go to that opponent as a walkover win (6 points). The board that left gets 0. Do this once for each opponent. The Core Committee must confirm it. For one Test only, use the Walkover choice when you enter a result."));
      var opts = (S.pub.table || []).map(function (r) { return [r.board, r.display + " (Group " + r.grp + ")"]; });
      var out = select(opts), oth = select(opts), nt = input(400);
      p.appendChild(field("Board that left", out)); p.appendChild(field("Opponent who gets the walkover", oth)); p.appendChild(field("Reason (needed)", nt));
      p.appendChild(btn("Give the walkover", async function () {
        if (!(await ask("Give the walkover to " + oth.options[oth.selectedIndex].text + " against " + out.options[out.selectedIndex].text + "? Both boards are told.", "Yes, give the walkover", "No, go back"))) return;
        var r = await rpc("dc_wtc_forfeit", { p_out: out.value, p_other: oth.value, p_note: nt.value });
        say("Walkover given for " + r.matches + (r.matches === 1 ? " match." : " matches.")); await reload();
      }));
    }
  ];
  function showPart(i, focus) {
    partIx = i; var host = document.getElementById("wtcPart"); host.textContent = "";
    var s = el("section"); s.setAttribute("aria-labelledby", "wdPartH"); var h = el("h3", PARTS[i]); h.id = "wdPartH"; h.tabIndex = -1; s.appendChild(h);
    RENDER[i](s); host.appendChild(s);
    try { sessionStorage.setItem("wtcPart", String(i)); } catch (e) {}
    if (focus) h.focus();
  }
  function build() {
    box.textContent = "";
    var q = pending();
    box.appendChild(el("p", "Group A and Group B each play 3 Tests against every other board of the same group. Win 6 points, tie 3, draw 2, loss 0."));
    var wrap = el("div", null, "fieldrow"), sel = document.createElement("select"); sel.id = "wtcPartSel";
    PARTS.forEach(function (t, i) {
      var n = i === 0 ? q.props + q.due + q.obj : i === 2 ? q.due : i === 5 ? q.obj : 0;
      var o = el("option", t + (n ? " (" + n + ")" : "")); o.value = String(i); sel.appendChild(o);
    });
    var lab = el("label", "Choose a part of the World Test Championship"); lab.setAttribute("for", "wtcPartSel");
    var go = el("button", "Show this part", "alt"); go.type = "button";
    wrap.appendChild(lab); wrap.appendChild(sel); wrap.appendChild(go); box.appendChild(wrap);
    var host = el("div"); host.id = "wtcPart"; host.setAttribute("aria-live", "polite"); box.appendChild(host);
    var start = partIx; if (!(start >= 0 && start < PARTS.length)) start = 0;
    sel.value = String(start);
    go.addEventListener("click", function () { showPart(parseInt(sel.value, 10), true); });
    showPart(start, false);
    var total = q.props + q.due + q.obj;
    if (window.__deskNavBadge) window.__deskNavBadge("wtcH", total ? total + " waiting" : "");
  }
  async function fetchAll() {
    var r = await Promise.all([rpc("dc_wtc_list"), rpc("dc_wtc_work"), rpc("public_wtc")]);
    S = { props: r[0], work: r[1], pub: r[2] };
  }
  async function reload() { await fetchAll(); build(); loaded = true; }
  function tryLoad() {
    if (loaded || panel.hidden) return;
    try { var v = parseInt(sessionStorage.getItem("wtcPart"), 10); if (v >= 0 && v < PARTS.length) partIx = v; } catch (e) {}
    reload().catch(function (e) { box.textContent = ""; box.appendChild(el("p", "This section could not be loaded. " + clean(e && e.message))); });
  }
  new MutationObserver(tryLoad).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
  var rl = document.getElementById("wtcReload");
  if (rl) rl.addEventListener("click", function () { loaded = false; tryLoad(); });
  tryLoad();
})();
