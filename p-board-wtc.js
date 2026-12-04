(function () {
  "use strict";
  var ask = window.IHCC.ask, fmtDate = window.IHCC.fmtDate, fmtTime = window.IHCC.fmtTime, pf = window.IHCC.pf;
  var sb = null, myCode = "", cur = null, busy = false, squads = {}, started = false;
  var BOARDS = window.IHCC.codePairs();
  var ST = {
    draft: "Draft. Only your board can see it", sent: "Sent. Waiting for the other board", changes: "The other board asked for changes", with_dc: "With the Deputy Chairman",
    approved: "Approved", refused: "Refused by the Deputy Chairman", lapsed: "Lapsed. It was not completed in time", withdrawn: "Withdrawn", cancelled: "Cancelled", declined: "Declined by the other board"
  };
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var uid = 0; function nid(p) { uid += 1; return p + uid; }
  function say(text, err) { var b = $("wtMsg"); b.hidden = !text; b.className = "msg" + (err ? " err" : ""); b.textContent = text || ""; if (text) b.focus(); }
  function clean(e) { return window.IHCCErr.text(e); }
  function when(t) { return t ? new Date(t).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" }) + " PKT" : ""; }
  function bname(code) { for (var i = 0; i < BOARDS.length; i++) if (BOARDS[i][0] === code) return BOARDS[i][1]; return code; }
  function opt(sel, value, text) { var o = el("option", "", text); o.value = value; sel.appendChild(o); return o; }
  function field(label, ctl, help) {
    var d = el("div", "field"), id = nid("wtf"), l = el("label", "fl", label); ctl.id = id; l.setAttribute("for", id);
    d.appendChild(l); if (help) { var h = el("p", "muted small", help); h.id = id + "h"; ctl.setAttribute("aria-describedby", h.id); d.appendChild(h); } d.appendChild(ctl); return d;
  }
  function inp(type, max, val) { var i = el("input"); i.type = type; if (max) i.maxLength = max; if (val != null) i.value = val; if (type === "text") i.autocomplete = "off"; return i; }
  function btn(text, fn, cls, aria) { var b = el("button", cls || "", text); b.type = "button"; if (aria) b.setAttribute("aria-label", aria); b.addEventListener("click", function () { if (busy) return; busy = true; Promise.resolve(fn()).catch(function (e) { say(clean(e), true); }).then(function () { busy = false; }); }); return b; }
  async function rpc(name, args) { var r = await sb.rpc(name, args || {}); if (r.error) throw r.error; return r.data; }
  async function getSquad(code) {
    if (squads[code] !== undefined) return squads[code];
    var d = null;
    try { var r = await sb.rpc("public_board_page", { p_board: code }); if (!r.error && r.data && r.data.open) d = r.data; } catch (e) { d = null; }
    squads[code] = d; return d;
  }
  function pLabel(p) { return (p.position ? p.position + ". " : "") + p.display_name + " (" + p.real_name + ")"; }
  function resultText(m) {
    if (!m.result) return "No result yet";
    var w = m.winner === m.a ? m.a_display : m.b_display;
    var t = m.result === "win" ? w + " won" : m.result === "walkover" ? w + " won by walkover" : m.result === "tie" ? "Tied" : "Drawn";
    if (m.score_a || m.score_b) t += ". Scores: " + m.a_display + " " + (m.score_a || "-") + ", " + m.b_display + " " + (m.score_b || "-");
    return t;
  }

  // ---------- list ----------
  async function showList() {
    cur = null; var root = $("wtRoot"); root.textContent = "";
    var res = await rpc("wtc_mine", { p_board: myCode });
    var rec = await rpc("wtc_board_matches", { p_board: myCode });
    var items = (res && res.items) || [];
    root.appendChild(startCard(res));
    var card = el("div", "card mcard mt16"); card.appendChild(el("h3", "", "Your World Test Championship proposals"));
    var ul = el("ul", "log");
    items.forEach(function (x) {
      var li = el("li", "", (x.name || "Unnamed series") + " (" + x.code + ") against " + x.opponent + ". " + ST[x.status] + ". " + (x.mine ? "Proposed by your board." : "Proposed by " + x.proposer + ".") +
        (x.first_match_ts ? " First Test: " + when(x.first_match_ts) + "." : "") + (x.decision_note ? " Note: " + x.decision_note : ""));
      li.appendChild(document.createTextNode(" "));
      li.appendChild(btn("Open", function () { return openProp(x.id); }, "secondary", "Open the proposal " + (x.name || "Unnamed series") + ", " + x.code));
      ul.appendChild(li);
    });
    if (!items.length) ul.appendChild(el("li", "", "No proposal yet."));
    card.appendChild(ul); root.appendChild(card);
    root.appendChild(recordCard(rec));
  }

  function startCard(res) {
    var card = el("div", "card mcard mt16"); card.appendChild(el("h3", "", "Start a Test series for the World Test Championship"));
    if (!res.group) { card.appendChild(el("p", "muted small", "Your board is not in a group of the World Test Championship in this cycle.")); return card; }
    card.appendChild(el("p", "muted small", "Your board is in Group " + res.group + ". You play exactly 3 Tests against each other board of your group, one series for each pair. The three Tests must be inside 21 days, and the first Test must be at least three days away when you send the proposal. The other board accepts, then the Deputy Chairman approves. A board can play only one series at a time. The Test captain is chosen from the first twelve of the squad."));
    var free = res.others.filter(function (o) { return !o.used; });
    if (!free.length) { card.appendChild(el("p", "", "You have a series with every board of your group already.")); return card; }
    var sp = el("select"); opt(sp, "", "Choose"); opt(sp, "no", "No sponsor"); opt(sp, "yes", "There is a sponsor");
    card.appendChild(field("Is there a sponsor?", sp));
    var ob = el("select"); opt(ob, "", "Choose a board"); free.forEach(function (o) { opt(ob, o.board, o.display); });
    card.appendChild(field("The other board (Group " + res.group + ")", ob));
    card.appendChild(btn("Start the proposal", async function () {
      if (!sp.value) { say("Please say whether there is a sponsor.", true); sp.focus(); return; }
      if (!ob.value) { say("Please choose the other board.", true); ob.focus(); return; }
      var r = await rpc("wtc_start", { p_board: myCode, p_other: ob.value, p_sponsor: sp.value === "yes" });
      say("The draft " + r.code + " is started. Fill the form below.", false);
      await openProp(r.id, true);
    }));
    return card;
  }

  // ---------- board record and objection ----------
  function recordCard(rec) {
    var card = el("div", "card mcard mt16"); card.appendChild(el("h3", "", "Our World Test Championship matches"));
    card.appendChild(el("p", "muted small", "When the Deputy Chairman enters a result, you have 48 hours to say it is wrong. After that the result is locked."));
    if (!rec.length) { card.appendChild(el("p", "", "No match is scheduled yet.")); return card; }
    rec.forEach(function (m) {
      var c = el("div", "mt16"); c.appendChild(el("h4", "", "Test " + m.no + " against " + m.opponent + ", " + when(m.ts) + (m.series_name ? ". " + m.series_name : "")));
      c.appendChild(el("p", "", "Result: " + resultText(m) + (m.result ? (m.locked ? ". Locked." : ". You can object until " + when(m.objection_until) + ".") : ".")));
      if (m.note && m.result) c.appendChild(el("p", "small", "Note: " + m.note));
      if (m.my_objection) c.appendChild(el("p", "small", "Your objection: " + m.my_objection.status + ". " + m.my_objection.note + (m.my_objection.decision_note ? " Deputy Chairman: " + m.my_objection.decision_note : "")));
      if (m.can_object) {
        var det = el("details"); det.appendChild(el("summary", "", "This result is wrong"));
        var res = el("select"); opt(res, "win", "One board won"); opt(res, "tie", "Tied"); opt(res, "draw", "Drawn");
        var win = el("select"); opt(win, m.a, m.a_display); opt(win, m.b, m.b_display);
        var nt = el("textarea"); nt.maxLength = 400;
        det.appendChild(field("The correct result", res));
        var wf = field("Which board won", win); det.appendChild(wf);
        res.addEventListener("change", function () { wf.hidden = res.value !== "win"; });
        det.appendChild(field("Why the result is wrong (5 to 400 characters)", nt));
        det.appendChild(btn("Send the objection", async function () {
          if (!(await ask("Send the objection? Your board can do this only once for this match.", "Yes, send it", "No, go back"))) return;
          await rpc("wtc_object", { p_match: m.id, p_result: res.value, p_winner: res.value === "win" ? win.value : null, p_note: nt.value });
          await showList(); say("The objection is sent to the Deputy Chairman.", false);
        }, "", "Send the objection for Test " + m.no + " against " + m.opponent));
        c.appendChild(det);
      }
      card.appendChild(c);
    });
    return card;
  }

  // ---------- detail ----------
  function myBoard(sp) { for (var i = 0; i < sp.boards.length; i++) if ((sp.boards[i].code || "").toUpperCase() === myCode.toUpperCase()) return sp.boards[i]; return null; }
  async function openProp(id, noFocus) {
    cur = await rpc("wtc_get", { p_id: id });
    renderDetail(); if (!noFocus) $("wtTitle").focus();
  }
  function line(ul, label, value) { ul.appendChild(el("li", "", label + ": " + value)); }
  function summary(sp) {
    var d = sp.data || {}, ul = el("ul", "log");
    line(ul, "Series name", d.name || "Not written yet");
    line(ul, "Group", sp.grp);
    line(ul, "Boards", sp.boards.map(function (b) { return b.display + (b.role === "proposer" ? " (proposer)" : ""); }).join(" and "));
    var ms = (d.formats && d.formats.Test) || [];
    ms.forEach(function (m, i) { line(ul, "Test " + (i + 1), fmtDate(m.d) + ", " + fmtTime(m.t)); });
    if (!ms.length) line(ul, "Tests", "Not written yet");
    sp.boards.forEach(function (b) { var c = d.captains && d.captains[b.code] && d.captains[b.code].Test; line(ul, "Test captain of " + b.display, c ? pf(c) : "Not chosen yet"); });
    line(ul, "Officials", (d.officials && d.officials.length) ? d.officials.map(function (o) { return pf(o) + (o.board === "outside" ? (o.org ? " (" + o.org + ")" : "") : " (" + bname(o.board) + ")"); }).join(" ") : "None yet");
    line(ul, "Officials are", d.pay === "paid" ? "Paid. " + (d.pay_text || "") : "Volunteers. No cost");
    line(ul, "Commentators", (d.commentators && d.commentators.length) ? d.commentators.map(function (o) { return pf(o) + (o.board === "outside" ? (o.org ? " (" + o.org + ")" : "") : " (" + bname(o.board) + ")"); }).join(" ") : "None");
    line(ul, "Live broadcast", d.broadcast && d.broadcast.yes ? "Yes. Channel: " + d.broadcast.channel : "No");
    line(ul, "Budget", d.budget || "Not written yet");
    line(ul, "Prizes", d.prizes || "Not written yet");
    if (sp.sponsor) {
      var s = d.sponsor || {};
      line(ul, "Sponsor", (s.name || "Not written yet") + (s.type ? " (" + s.type + ")" : ""));
      line(ul, "Amount given", s.amount || "Not written yet"); line(ul, "Where the money will be used", s.use || "Not written yet");
      line(ul, "What the sponsor gets in return", s.ret || "Not written yet"); line(ul, "Proof that the sponsor agreed", s.proof || "Not written yet");
    } else line(ul, "Sponsor", "No sponsor");
    return ul;
  }
  function deadlines(sp) {
    if (sp.status !== "sent" || !sp.sent_at || !sp.first_match_ts) return "";
    var a = new Date(sp.sent_at).getTime() + 7 * 864e5, b = new Date(sp.first_match_ts).getTime() - 3 * 864e5;
    return "The other board must accept by " + when(Math.min(a, b)) + ". After that the proposal lapses.";
  }
  function renderDetail() {
    var sp = cur, root = $("wtRoot"); root.textContent = "";
    var mb = myBoard(sp), mine = mb && mb.role === "proposer";
    root.appendChild(btn("Back to the World Test Championship tab", showList, "secondary"));
    var card = el("div", "card mcard mt16");
    var h = el("h3", "", (sp.name || "Unnamed series") + " (" + sp.code + ")"); h.id = "wtTitle"; h.tabIndex = -1; card.appendChild(h);
    card.appendChild(el("p", "", "Status: " + ST[sp.status] + "." + (sp.decision_note ? " Note: " + sp.decision_note : "")));
    var dl = deadlines(sp); if (dl) card.appendChild(el("p", "small", dl));
    if (sp.status === "with_dc") card.appendChild(el("p", "small", "If the Deputy Chairman has not decided two days before the first Test, the proposal is refused automatically."));
    sp.boards.forEach(function (b) { card.appendChild(el("p", "small", b.display + (b.role === "proposer" ? " (proposer)" : "") + ": " + (b.accepted ? "accepted" : "has not accepted") + (b.change_note ? ". Asked for changes: " + b.change_note : "") + ".")); });
    root.appendChild(card);
    if (mine && (sp.status === "draft" || sp.status === "changes")) root.appendChild(editor(sp));
    else { var sc = el("div", "card mcard mt16"); sc.appendChild(el("h3", "", "The proposal")); sc.appendChild(summary(sp)); root.appendChild(sc); }
    if ((sp.matches || []).length) {
      var mc = el("div", "card mcard mt16"); mc.appendChild(el("h3", "", "The three Tests")); var mu = el("ul", "log");
      sp.matches.forEach(function (m) { mu.appendChild(el("li", "", "Test " + m.no + ": " + when(m.ts) + ". " + resultText(m) + ".")); });
      mc.appendChild(mu); root.appendChild(mc);
    }
    var ac = el("div", "card mcard mt16"); ac.appendChild(el("h3", "", "Actions")); var any = false;
    if (!mine && sp.status === "sent" && mb) {
      any = true;
      ac.appendChild(btn("Accept this proposal for my board", async function () { await rpc("wtc_accept", { p_id: sp.id }); await openProp(sp.id, true); say("Accepted. The proposal is now with the Deputy Chairman.", false); }));
      var note = el("textarea"); note.maxLength = 400; ac.appendChild(field("Or ask for changes, or decline. Write what should change, or why you decline (5 to 400 characters)", note));
      ac.appendChild(btn("Ask for changes", async function () { await rpc("wtc_ask_changes", { p_id: sp.id, p_note: note.value }); await openProp(sp.id, true); say("Sent. The proposing board can now edit and send the proposal again.", false); }, "secondary"));
      ac.appendChild(btn("Decline this proposal", async function () {
        if (!(await ask("Decline this proposal? It ends here and the proposing board must write a new one.", "Yes, decline it", "No, go back"))) return;
        await rpc("wtc_decline", { p_id: sp.id, p_note: note.value }); await openProp(sp.id, true); say("The proposal is declined. The proposing board can see your reason.", false);
      }, "secondary"));
    }
    if (mine && (sp.status === "draft" || sp.status === "sent" || sp.status === "changes")) {
      any = true;
      ac.appendChild(btn(sp.status === "draft" ? "Delete this draft" : "Withdraw this proposal", async function () {
        if (!(await ask(sp.status === "draft" ? "Delete this draft?" : "Withdraw this proposal? It ends here and cannot be reopened.", sp.status === "draft" ? "Yes, delete the draft" : "Yes, withdraw it", "No, go back"))) return;
        await rpc("wtc_withdraw", { p_id: sp.id }); await showList(); say("Done.", false);
      }, "secondary"));
    }
    if (sp.status === "approved") { any = true; ac.appendChild(el("p", "", "This series is approved. The three Tests are on the match list. If a date must change or the series must be cancelled, tell the Deputy Chairman.")); }
    if (any) root.appendChild(ac);
    var lg = el("div", "card mcard mt16"); lg.appendChild(el("h3", "", "History")); var lu = el("ul", "log");
    (sp.log || []).forEach(function (l) { lu.appendChild(el("li", "", when(l.at) + " · " + l.action + (l.detail && l.detail.note ? ". " + l.detail.note : ""))); });
    lg.appendChild(lu); root.appendChild(lg);
  }

  // ---------- editor ----------
  function personRow(parent, list, kind, banned, init) {
    var r = el("div", "mt16"), bsel = el("select"); opt(bsel, "", "Choose the board of this person");
    BOARDS.forEach(function (b) { if (banned.indexOf(b[0]) < 0) opt(bsel, b[0], b[1]); }); opt(bsel, "outside", "Not in a squad (write the names)");
    r.appendChild(field(kind + ": board", bsel));
    var psel = el("select"); opt(psel, "", "Choose"); var pf_ = field(kind + ": person", psel); r.appendChild(pf_);
    var d1 = inp("text", 80), d2 = inp("text", 80), org = inp("text", 100);
    var man = el("div"); man.hidden = true;
    man.appendChild(field(kind + ": display name", d1)); man.appendChild(field(kind + ": real name", d2)); man.appendChild(field(kind + ": board or group of this person (write it, or leave empty)", org)); r.appendChild(man);
    var item = { people: [] };
    async function loadPeople(code) {
      psel.textContent = ""; opt(psel, "", "Choose"); item.people = [];
      var d = await getSquad(code); item.people = (d && d.squad) || [];
      item.people.forEach(function (p, n) { opt(psel, String(n), pLabel(p)); });
      if (!item.people.length) opt(psel, "", "The squad of this board is not open");
    }
    bsel.addEventListener("change", async function () {
      var out = bsel.value === "outside"; man.hidden = !out; pf_.hidden = out || !bsel.value;
      if (bsel.value && !out) await loadPeople(bsel.value);
    });
    pf_.hidden = true;
    r.appendChild(btn("Remove this " + kind.toLowerCase(), function () { parent.removeChild(r); list.splice(list.indexOf(item), 1); }, "secondary"));
    parent.appendChild(r); list.push(item);
    item.fill = async function (o) {
      bsel.value = o.board || ""; if (o.board === "outside") { man.hidden = false; pf_.hidden = true; d1.value = o.display_name || ""; d2.value = o.real_name || ""; org.value = o.org || ""; return; }
      if (!o.board) return; pf_.hidden = false; await loadPeople(o.board);
      for (var i = 0; i < item.people.length; i++) if (item.people[i].display_name === o.display_name && item.people[i].real_name === o.real_name) psel.value = String(i);
    };
    if (init) item.fill(init);
    item.get = function () {
      if (!bsel.value) return null;
      if (bsel.value === "outside") { var a = d1.value.trim(), b = d2.value.trim(); return (a && b) ? { display_name: a, real_name: b, board: "outside", org: org.value.trim() } : null; }
      if (psel.value === "") return null; var p = item.people[parseInt(psel.value, 10)]; return p ? { display_name: p.display_name, real_name: p.real_name, board: bsel.value } : null;
    };
    return item;
  }

  function editor(sp) {
    var d = sp.data || {}, codes = sp.boards.map(function (b) { return b.code; });
    var card = el("div", "card mcard mt16"); card.appendChild(el("h3", "", "The form"));
    if (sp.status === "changes") card.appendChild(el("p", "msg", "The other board asked for changes. Change the form and send it again. The other board must accept again."));
    card.appendChild(el("p", "muted small", "All times are Pakistan time (PKT). This is a World Test Championship series: exactly three Tests, all inside 21 days. Save the draft and come back, or use Check and send at the end."));

    card.appendChild(el("h4", "", "Series name"));
    var nameIn = inp("text", 120, d.name || (sp.boards.map(function (b) { return b.join || b.display; }).join(" vs ") + " World Test Championship Series")); card.appendChild(field("Series name", nameIn));

    card.appendChild(el("h4", "", "The three Tests (PKT)"));
    var ex = (d.formats && d.formats.Test) || [], rows = [];
    for (var i = 0; i < 3; i++) {
      var di = inp("date", 0, ex[i] ? ex[i].d : ""), ti = inp("time", 0, ex[i] ? ex[i].t : "21:15");
      card.appendChild(field("Test " + (i + 1) + ": date", di)); card.appendChild(field("Test " + (i + 1) + ": time (PKT)", ti)); rows.push([di, ti]);
    }
    var restIn = inp("text", 200, d.rest || ""); card.appendChild(field("Rest days (write the dates, or leave empty for none)", restIn));
    var resIn = inp("date", 0, d.reserve || ""); card.appendChild(field("Reserve date (leave empty for none)", resIn, "The three Tests and the reserve date must be inside 21 days."));
    var clashIn = inp("text", 200, d.clash || "none"); card.appendChild(field("Clash with IHCC events", clashIn));

    card.appendChild(el("h4", "", "Test captains"));
    card.appendChild(el("p", "muted small", "Choose the Test captain of each board. The list shows the first twelve of the squad."));
    var capState = {}, capBox = el("div"); card.appendChild(capBox);
    sp.boards.forEach(function (b) { capState[b.code] = d.captains && d.captains[b.code] && d.captains[b.code].Test ? d.captains[b.code].Test : null; });
    (async function () {
      for (var k = 0; k < sp.boards.length; k++) {
        var b = sp.boards[k], sd = await getSquad(b.code), top = ((sd && sd.squad) || []).filter(function (p) { return p.position <= 12; });
        if (!top.length) { capBox.appendChild(el("p", "msg err", "The squad of " + b.display + " is not open, so its captain cannot be chosen.")); continue; }
        var sel = el("select"); opt(sel, "", "Choose"); top.forEach(function (p, n) { opt(sel, String(n), pLabel(p)); });
        var c = capState[b.code]; if (c) for (var q = 0; q < top.length; q++) if (top[q].display_name === c.display_name && top[q].real_name === c.real_name) sel.value = String(q);
        (function (bc, tp, s) { s.addEventListener("change", function () { capState[bc] = s.value === "" ? null : { display_name: tp[+s.value].display_name, real_name: tp[+s.value].real_name }; }); })(b.code, top, sel);
        capBox.appendChild(field("Test captain of " + b.display, sel));
      }
    })();

    card.appendChild(el("h4", "", "Officials, commentators and broadcast"));
    card.appendChild(el("p", "muted small", "Add at least two officials. An official must not belong to either board that plays."));
    var offBox = el("div"), offs = []; card.appendChild(offBox);
    card.appendChild(btn("Add an official", function () { personRow(offBox, offs, "Official", codes); }, "secondary"));
    (d.officials && d.officials.length ? d.officials : [null, null]).forEach(function (o) { personRow(offBox, offs, "Official", codes, o); });
    var payIn = el("select"); opt(payIn, "vol", "Volunteers. No cost."); opt(payIn, "paid", "Paid"); payIn.value = d.pay === "paid" ? "paid" : "vol"; card.appendChild(field("Are the officials volunteers or paid?", payIn));
    var payTxt = inp("text", 200, d.pay_text || ""); var payBox = field("The amount, and which board pays how much (IHCC pays nothing)", payTxt); payBox.hidden = payIn.value !== "paid"; card.appendChild(payBox);
    payIn.addEventListener("change", function () { payBox.hidden = payIn.value !== "paid"; });
    card.appendChild(el("h5", "", "Commentators"));
    var comBox = el("div"), coms = []; card.appendChild(comBox);
    card.appendChild(btn("Add a commentator", function () { personRow(comBox, coms, "Commentator", []); }, "secondary"));
    (d.commentators || []).forEach(function (o) { personRow(comBox, coms, "Commentator", [], o); });
    var bcIn = el("select"); opt(bcIn, "", "Choose"); opt(bcIn, "yes", "Yes"); opt(bcIn, "no", "No"); bcIn.value = d.broadcast ? (d.broadcast.yes ? "yes" : "no") : ""; card.appendChild(field("Live broadcast", bcIn));
    var chIn = inp("text", 150, (d.broadcast && d.broadcast.channel) || ""); var chBox = field("Channel of the live broadcast", chIn); chBox.hidden = bcIn.value !== "yes"; card.appendChild(chBox);
    bcIn.addEventListener("change", function () { chBox.hidden = bcIn.value !== "yes"; });

    card.appendChild(el("h4", "", "Budget and prizes"));
    var budIn = inp("text", 400, d.budget || "No cost"); card.appendChild(field("Budget (write the total and each cost and who pays, or No cost)", budIn));
    var przIn = el("textarea"); przIn.maxLength = 400; przIn.value = d.prizes || "One certificate for the winner of the series, given by the boards together. No cash prize."; card.appendChild(field("Prizes (no cash prize)", przIn));

    var sp_ = d.sponsor || {}, spType, spName, spAmt, spUse, spRet, spProof;
    if (sp.sponsor) {
      card.appendChild(el("h4", "", "Sponsor"));
      card.appendChild(el("p", "muted small", "The money goes to the IHCC CFO's account. The Deputy Chairman will check it before he approves."));
      spName = inp("text", 120, sp_.name || ""); card.appendChild(field("Sponsor's name", spName));
      spType = el("select"); opt(spType, "", "Choose"); opt(spType, "Company", "Company"); opt(spType, "Individual", "Individual"); spType.value = sp_.type || ""; card.appendChild(field("Company or individual", spType));
      spAmt = inp("text", 200, sp_.amount || ""); card.appendChild(field("How much was given", spAmt, "Write the amount and the currency, for example 5,000 PKR."));
      spUse = el("textarea"); spUse.maxLength = 400; spUse.value = sp_.use || ""; card.appendChild(field("Where the money will be used", spUse));
      spRet = inp("text", 300, sp_.ret || ""); card.appendChild(field("What the sponsor gets in return", spRet));
      spProof = inp("text", 300, sp_.proof || ""); card.appendChild(field("Proof that the sponsor agreed", spProof, "Say where it is, for example a WhatsApp chat or an email."));
    }

    function collect() {
      var o = { name: nameIn.value.trim(), formats: { Test: rows.map(function (r) { return { d: r[0].value, t: r[1].value }; }) }, reserve: resIn.value || "", rest: restIn.value.trim(), clash: clashIn.value.trim() || "none", captains: {}, officials: [], commentators: [],
        pay: payIn.value, pay_text: payIn.value === "paid" ? payTxt.value.trim() : "", broadcast: { yes: bcIn.value === "yes", channel: bcIn.value === "yes" ? chIn.value.trim() : "" }, budget: budIn.value.trim(), prizes: przIn.value.trim() };
      if (bcIn.value === "") delete o.broadcast.yes;
      sp.boards.forEach(function (b) { o.captains[b.code] = capState[b.code] ? { Test: capState[b.code] } : {}; });
      offs.forEach(function (it) { var p = it.get(); if (p) o.officials.push(p); });
      coms.forEach(function (it) { var p = it.get(); if (p) o.commentators.push(p); });
      if (sp.sponsor) o.sponsor = { name: spName.value.trim(), type: spType.value, amount: spAmt.value.trim(), use: spUse.value.trim(), ret: spRet.value.trim(), proof: spProof.value.trim() };
      return o;
    }
    card.appendChild(btn("Save the draft", async function () { await rpc("wtc_save", { p_id: sp.id, p_data: collect() }); say("The draft is saved.", false); }, "secondary"));
    card.appendChild(btn("Check and send to the other board", async function () {
      await rpc("wtc_save", { p_id: sp.id, p_data: collect() });
      await rpc("wtc_send", { p_id: sp.id });
      await openProp(sp.id, true); say("Sent. The other board will now read it on its Management page and accept it.", false);
    }));
    return card;
  }

  window.__wtcLoad = async function (sbx, code, me) {
    sb = sbx; myCode = code;
    if (!(me && (me.role === "director" || me.role === "deputy"))) return;
    if (started && cur) return;
    started = true;
    try { await showList(); } catch (e) { $("wtRoot").textContent = ""; say(clean(e), true); }
  };
})();
