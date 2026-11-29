(function () {
  "use strict";
  var sb = null, myCode = "", cur = null, busy = false, squads = {}, started = false;
  var BOARDS = [
    ["AHCB", "Afghanistan Hand Cricket Board"], ["BHCB", "Bangladesh Hand Cricket Board"], ["BCHCI", "Board of Control for Hand Cricket in India"],
    ["EHCB", "Emirates Hand Cricket Board"], ["EWHCB", "England and Wales Hand Cricket Board"], ["HCAN", "Hand Cricket Association of Nepal"],
    ["HCA", "Hand Cricket Australia"], ["HCSA", "Hand Cricket South Africa"], ["NZHC", "New Zealand Hand Cricket"],
    ["PHCB", "Pakistan Hand Cricket Board"], ["SLHC", "Sri Lanka Hand Cricket"], ["USAHC", "USA Hand Cricket"]
  ];
  var FORMATS = [["T20", "T20", "21:30"], ["ODI", "ODI", "21:15"], ["Test", "Test", "21:15"]];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var ST = {
    draft: "Draft. Only your board can see it", sent: "Sent. Waiting for the other boards", changes: "A board asked for changes", with_gs: "With the General Secretary",
    approved: "Approved", refused: "Refused", lapsed: "Lapsed. It was not completed in time", withdrawn: "Withdrawn", cancelled: "Cancelled", stopped: "Stopped by the Chairman", declined: "Declined by a board"
  };
  var $ = function (id) { return document.getElementById(id); };
  function ask(q, yes, no) { return window.IHCCDialog ? window.IHCCDialog.ask(q, yes, no) : Promise.resolve(window.confirm(q)); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var uid = 0; function nid(p) { uid += 1; return p + uid; }
  function say(text, err) { var b = $("spMsg"); b.hidden = !text; b.className = "msg" + (err ? " err" : ""); b.textContent = text || ""; if (text) b.focus(); }
  function clean(e) { return window.IHCCErr.text(e); }
  function when(t) { return new Date(t).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" }) + " PKT"; }
  function fmtDate(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ""); return m ? (parseInt(m[3], 10) + " " + MONTHS[parseInt(m[2], 10) - 1] + " " + m[1]) : ""; }
  function fmtTime(v) { var m = /^(\d{2}):(\d{2})/.exec(v || ""); if (!m) return ""; var h = parseInt(m[1], 10), ap = h >= 12 ? "PM" : "AM"; h = h % 12; if (h === 0) h = 12; return h + ":" + m[2] + " " + ap; }
  function bname(code) { for (var i = 0; i < BOARDS.length; i++) if (BOARDS[i][0] === code) return BOARDS[i][1]; return code; }
  function listText(a) { return a.length <= 1 ? (a[0] || "") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
  function opt(sel, value, text) { var o = el("option", "", text); o.value = value; sel.appendChild(o); return o; }
  function field(label, ctl, help) {
    var d = el("div", "field"), id = nid("spf"), l = el("label", "fl", label); ctl.id = id; l.setAttribute("for", id);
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

  // ---------- list ----------
  async function showList() {
    cur = null; var root = $("spRoot"); root.textContent = "";
    var res = await rpc("sp_mine", { p_board: myCode });
    var items = (res && res.items) || [];
    var card = el("div", "card mcard mt16"); card.appendChild(el("h3", "", "Your proposals"));
    var ul = el("ul", "log");
    items.forEach(function (x) {
      var li = el("li", "", (x.name || "Unnamed series") + " (" + x.code + "). " + ST[x.status] + ". " + (x.mine ? "Proposed by your board." : "Proposed by " + x.proposer + ".") +
        (x.status === "sent" ? " Accepted by " + x.accepted + " of " + x.total + " boards." : "") + (x.first_match_ts ? " First match: " + when(x.first_match_ts) + "." : "") + (x.decision_note ? " Note: " + x.decision_note : ""));
      li.appendChild(document.createTextNode(" "));
      li.appendChild(btn("Open", function () { return openProp(x.id); }, "secondary", "Open the proposal " + (x.name || "Unnamed series") + ", " + x.code));
      ul.appendChild(li);
    });
    if (!items.length) ul.appendChild(el("li", "", "No proposals yet."));
    card.appendChild(ul); root.appendChild(card);
    root.appendChild(startCard());
  }

  function startCard() {
    var card = el("div", "card mcard mt16"); card.appendChild(el("h3", "", "Start a new series proposal"));
    card.appendChild(el("p", "muted small", "You fill the form. The other boards then read it on their Management page and accept it. When all boards have accepted, it goes to the General Secretary. The first match must be at least three days away when the proposal is sent. A board can play only one series at a time. A series can last at most 60 days, from the first match to the last match or the reserve date."));
    var sp = el("select"); opt(sp, "", "Choose"); opt(sp, "no", "No sponsor"); opt(sp, "yes", "There is a sponsor");
    card.appendChild(field("Is there a sponsor?", sp));
    var kind = el("select"); opt(kind, "", "Choose"); opt(kind, "bilateral", "Two boards"); opt(kind, "multi", "Three or more boards");
    card.appendChild(field("How many boards play?", kind));
    var box = el("div"), sels = [];
    function addSel() {
      var s = el("select"); opt(s, "", "Choose a board"); BOARDS.forEach(function (b) { if (b[0] !== myCode) opt(s, b[0], b[1]); });
      sels.push(s); box.appendChild(field("Other board " + sels.length, s));
    }
    var more = btn("Add another board", function () { if (sels.length < 7) { addSel(); sels[sels.length - 1].focus(); } }, "secondary");
    more.hidden = true;
    kind.addEventListener("change", function () {
      box.textContent = ""; sels.length = 0; if (!kind.value) { more.hidden = true; return; }
      addSel(); if (kind.value === "multi") { addSel(); more.hidden = false; } else more.hidden = true;
    });
    card.appendChild(box); card.appendChild(more);
    card.appendChild(btn("Start the proposal", async function () {
      if (!sp.value) { say("Please say whether there is a sponsor.", true); sp.focus(); return; }
      if (!kind.value) { say("Please choose how many boards play.", true); kind.focus(); return; }
      var codes = sels.map(function (s) { return s.value; }).filter(function (v) { return v; });
      if (codes.length !== sels.length) { say("Please choose every board you added.", true); return; }
      var r = await rpc("sp_start", { p_board: myCode, p_sponsor: sp.value === "yes", p_kind: kind.value, p_others: codes });
      say("The draft " + r.code + " is started. Fill the form below.", false);
      await openProp(r.id, true);
    }));
    return card;
  }

  // ---------- detail ----------
  function myBoard(sp) { for (var i = 0; i < sp.boards.length; i++) if ((sp.boards[i].code || "").toUpperCase() === myCode.toUpperCase()) return sp.boards[i]; return null; }
  async function openProp(id, noFocus) {
    cur = await rpc("sp_get", { p_id: id });
    renderDetail(); if (!noFocus) $("spTitle").focus();
  }
  function line(ul, label, value) { ul.appendChild(el("li", "", label + ": " + value)); }
  function pf(p) { return "Display name: " + p.display_name + ".. Real name: " + p.real_name + ".."; }
  function summary(sp) {
    var d = sp.data || {}, ul = el("ul", "log");
    line(ul, "Series name", d.name || "Not written yet");
    line(ul, "Boards", listText(sp.boards.map(function (b) { return b.display + (b.role === "proposer" ? " (proposer)" : ""); })));
    FORMATS.forEach(function (f) {
      var ms = (d.formats && d.formats[f[0]]) || [];
      line(ul, f[1] + " series", ms.length ? ms.length + (ms.length === 1 ? " match. " : " matches. ") + ms.map(function (m, i) { return "Match " + (i + 1) + ": " + fmtDate(m.d) + ", " + fmtTime(m.t); }).join(". ") + "." : "Not played");
    });
    line(ul, "Reserve date", d.reserve ? fmtDate(d.reserve) : "None");
    line(ul, "Rest days", d.rest || "None");
    line(ul, "Clash with IHCC events", d.clash || "none");
    sp.boards.forEach(function (b) {
      var c = (d.captains && d.captains[b.code]) || {}, parts = [];
      FORMATS.forEach(function (f) { if (c[f[0]]) parts.push(f[1] + " " + pf(c[f[0]])); });
      line(ul, "Captains of " + b.display, parts.length ? parts.join(" ") : "Not chosen yet");
    });
    line(ul, "Officials", (d.officials && d.officials.length) ? d.officials.map(function (o) { return pf(o) + (o.board === "outside" ? (o.org ? " (" + o.org + ")" : "") : " (" + bname(o.board) + ")"); }).join(" ") : "None yet");
    line(ul, "Officials are", d.pay === "paid" ? "Paid. " + (d.pay_text || "") : "Volunteers. No cost");
    line(ul, "Commentators", (d.commentators && d.commentators.length) ? d.commentators.map(function (o) { return pf(o) + (o.board === "outside" ? (o.org ? " (" + o.org + ")" : "") : " (" + bname(o.board) + ")"); }).join(" ") : "None");
    line(ul, "Live broadcast", d.broadcast && d.broadcast.yes ? "Yes. Channel: " + d.broadcast.channel : "No");
    line(ul, "Budget", d.budget || "Not written yet");
    line(ul, "Prizes", d.prizes || "Not written yet");
    if (sp.sponsor) {
      var s = d.sponsor || {};
      line(ul, "Sponsor", (s.name || "Not written yet") + (s.type ? " (" + s.type + ")" : ""));
      line(ul, "Amount given", s.amount || "Not written yet");
      line(ul, "Where the money will be used", s.use || "Not written yet");
      line(ul, "What the sponsor gets in return", s.ret || "Not written yet");
      line(ul, "Proof that the sponsor agreed", s.proof || "Not written yet");
    } else line(ul, "Sponsor", "No sponsor");
    return ul;
  }
  function deadlines(sp) {
    if (sp.status !== "sent" || !sp.sent_at || !sp.first_match_ts) return "";
    var a = new Date(sp.sent_at).getTime() + 7 * 864e5, b = new Date(sp.first_match_ts).getTime() - 3 * 864e5;
    return "The other boards must all accept by " + when(Math.min(a, b)) + ". After that the proposal lapses.";
  }
  function renderDetail() {
    var sp = cur, root = $("spRoot"); root.textContent = "";
    var mb = myBoard(sp), mine = mb && mb.role === "proposer";
    root.appendChild(btn("Back to your proposals", showList, "secondary"));
    var card = el("div", "card mcard mt16");
    var h = el("h3", "", (sp.name || "Unnamed series") + " (" + sp.code + ")"); h.id = "spTitle"; h.tabIndex = -1; card.appendChild(h);
    card.appendChild(el("p", "", "Status: " + ST[sp.status] + "." + (sp.decision_note ? " Note: " + sp.decision_note : "")));
    var dl = deadlines(sp); if (dl) card.appendChild(el("p", "small", dl));
    if (sp.edited_at) card.appendChild(el("p", "msg", "The General Secretary changed this series on " + when(sp.edited_at) + ". The History below says what was changed and why."));
    var bl = el("ul", "log");
    sp.boards.forEach(function (b) { bl.appendChild(el("li", "", b.display + (b.role === "proposer" ? " (proposer)" : "") + ": " + (b.accepted ? "accepted" : "has not accepted") + (b.change_note ? ". Asked for changes: " + b.change_note : "") + ".")); });
    card.appendChild(bl);
    root.appendChild(card);

    if (mine && (sp.status === "draft" || sp.status === "changes")) {
      root.appendChild(editor(sp));
    } else {
      var sc = el("div", "card mcard mt16"); sc.appendChild(el("h3", "", "The proposal")); sc.appendChild(summary(sp)); root.appendChild(sc);
    }
    var ac = el("div", "card mcard mt16"); ac.appendChild(el("h3", "", "Actions")); var any = false;
    if (!mine && sp.status === "sent" && mb) {
      any = true;
      if (!mb.accepted) {
        ac.appendChild(btn("Accept this proposal for my board", async function () { var r = await rpc("sp_accept", { p_id: sp.id }); await openProp(sp.id, true); say(r.status === "with_gs" ? "All boards have accepted. The proposal is now with the General Secretary." : "Accepted. Waiting for the other boards.", false); }));
        var note = el("textarea"); note.maxLength = 400; ac.appendChild(field("Or ask for changes, or decline. Write what should change, or why you decline (5 to 400 characters)", note));
        ac.appendChild(btn("Ask for changes", async function () { await rpc("sp_ask_changes", { p_id: sp.id, p_note: note.value }); await openProp(sp.id, true); say("Sent. The proposing board can now edit and send the proposal again.", false); }, "secondary"));
        ac.appendChild(btn("Decline this proposal", async function () {
          if (!(await ask("Decline this proposal? It ends here and the proposing board must write a new one.", "Yes, decline it", "No, go back"))) return;
          await rpc("sp_decline", { p_id: sp.id, p_note: note.value }); await openProp(sp.id, true); say("The proposal is declined. The proposing board can see your reason.", false);
        }, "secondary"));
      } else {
        ac.appendChild(el("p", "", "Your board has accepted. You can take the acceptance back while other boards are still deciding."));
        ac.appendChild(btn("Take back our acceptance", async function () { await rpc("sp_take_back_accept", { p_id: sp.id }); await openProp(sp.id, true); say("Your acceptance is taken back.", false); }, "secondary"));
      }
    }
    if (mine && (sp.status === "draft" || sp.status === "sent" || sp.status === "changes")) {
      any = true;
      ac.appendChild(btn(sp.status === "draft" ? "Delete this draft" : "Withdraw this proposal", async function () {
        if (!(await ask(sp.status === "draft" ? "Delete this draft?" : "Withdraw this proposal? It ends here and cannot be reopened.", sp.status === "draft" ? "Yes, delete the draft" : "Yes, withdraw it", "No, go back"))) return;
        await rpc("sp_withdraw", { p_id: sp.id }); await showList(); say("Done.", false);
      }, "secondary"));
    }
    if (sp.status === "approved") { any = true; ac.appendChild(el("p", "", "This series is approved. The boards cannot change it now. If a date, an official or another small thing must change, or if the series must be cancelled, tell the General Secretary, who does it and writes the reason.")); }
    if (any) root.appendChild(ac);
    var lg = el("div", "card mcard mt16"); lg.appendChild(el("h3", "", "History")); var lu = el("ul", "log");
    (sp.log || []).forEach(function (l) { lu.appendChild(el("li", "", when(l.at) + " · " + l.action + (l.detail && l.detail.note ? ". " + l.detail.note : "") + (l.detail && l.detail.why ? ". " + l.detail.why : ""))); });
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
    var item = { bsel: bsel, psel: psel, d1: d1, d2: d2, org: org, row: r, people: [] };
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
    if (sp.status === "changes") card.appendChild(el("p", "msg", "A board asked for changes. Change the form and send it again. All boards must accept again."));
    card.appendChild(el("p", "muted small", "All times are Pakistan time (PKT). Add every part of the form, then use Check and send at the end. You can save the draft and come back."));

    // Part 1
    card.appendChild(el("h4", "", "Series name and boards"));
    var nameIn = inp("text", 120, d.name || (sp.boards.map(function (b) { return b.join || b.display; }).join(" vs ") + " Hand Cricket Series " + new Date().getFullYear())); card.appendChild(field("Series name", nameIn));

    // Part 2 and 3
    card.appendChild(el("h4", "", "Formats and schedule (PKT)"));
    card.appendChild(el("p", "muted small", "Choose how many matches are played in each format. Choose 0 for a format that is not played. Each format is a separate series with its own winner."));
    var counts = {}, boxes = {};
    FORMATS.forEach(function (f) {
      var sel = el("select"); for (var n = 0; n <= 9; n++) opt(sel, String(n), String(n)); counts[f[0]] = sel;
      card.appendChild(field(f[1] + " series: number of matches", sel));
      var box = el("div"); boxes[f[0]] = box; card.appendChild(box);
      function rows(n, vals) {
        while (box.children.length > n) box.removeChild(box.lastChild);
        for (var i = box.children.length; i < n; i++) {
          var r = el("div"), di = inp("date"), ti = inp("time", 0, (vals && vals[i] && vals[i].t) || f[2]); if (vals && vals[i]) di.value = vals[i].d;
          r.appendChild(field(f[1] + " match " + (i + 1) + ": date", di)); r.appendChild(field(f[1] + " match " + (i + 1) + ": time (PKT)", ti)); box.appendChild(r);
        }
      }
      sel.addEventListener("change", function () { rows(parseInt(sel.value, 10)); renderCaps(); });
      var ex = (d.formats && d.formats[f[0]]) || []; sel.value = String(ex.length); rows(ex.length, ex);
    });
    var restIn = inp("text", 200, d.rest || ""); card.appendChild(field("Rest days (write the dates, or leave empty for none)", restIn));
    var resIn = inp("date", 0, d.reserve || ""); card.appendChild(field("Reserve date (leave empty for none)", resIn, "The series can last at most 60 days, from the first match to the last match or this date."));
    var clashIn = inp("text", 200, d.clash || "none"); card.appendChild(field("Clash with IHCC events", clashIn));

    // Captains
    card.appendChild(el("h4", "", "Captains"));
    card.appendChild(el("p", "muted small", "Choose the captain of each board for each format that is played. The list shows the first twelve of the squad."));
    var capBox = el("div"); card.appendChild(capBox);
    var capState = {}; sp.boards.forEach(function (b) { capState[b.code] = {}; FORMATS.forEach(function (f) { var c = d.captains && d.captains[b.code] && d.captains[b.code][f[0]]; if (c) capState[b.code][f[0]] = c; }); });
    async function renderCaps() {
      capBox.textContent = "";
      var played = FORMATS.filter(function (f) { return parseInt(counts[f[0]].value, 10) > 0; });
      if (!played.length) { capBox.appendChild(el("p", "muted small", "Choose the number of matches first. The captains appear here.")); return; }
      for (var i = 0; i < sp.boards.length; i++) {
        var b = sp.boards[i], fs = el("fieldset"); fs.appendChild(el("legend", "", b.display)); capBox.appendChild(fs);
        var sd = await getSquad(b.code), top = ((sd && sd.squad) || []).filter(function (p) { return p.position <= 12; });
        if (!top.length) fs.appendChild(el("p", "msg err", "The squad of this board is not open, so its captain cannot be chosen."));
        played.forEach(function (f) {
          var sel = el("select"); opt(sel, "", "Choose"); top.forEach(function (p, n) { opt(sel, String(n), pLabel(p)); });
          var c = capState[b.code][f[0]]; if (c) for (var k = 0; k < top.length; k++) if (top[k].display_name === c.display_name && top[k].real_name === c.real_name) sel.value = String(k);
          (function (bc, fk, tp, s) { s.addEventListener("change", function () { if (s.value === "") delete capState[bc][fk]; else capState[bc][fk] = { display_name: tp[+s.value].display_name, real_name: tp[+s.value].real_name }; }); })(b.code, f[0], top, sel);
          fs.appendChild(field("Captain for " + f[1], sel));
        });
      }
    }
    renderCaps();

    // Officials
    card.appendChild(el("h4", "", "Officials, commentators and broadcast"));
    card.appendChild(el("p", "muted small", "Add at least two officials. An official must not belong to a board that plays in this series."));
    var offBox = el("div"), offs = []; card.appendChild(offBox);
    card.appendChild(btn("Add an official", function () { personRow(offBox, offs, "Official", codes); }, "secondary"));
    var offInit = d.officials && d.officials.length ? d.officials : [null, null];
    offInit.forEach(function (o) { personRow(offBox, offs, "Official", codes, o); });
    var payIn = el("select"); opt(payIn, "vol", "Volunteers. No cost."); opt(payIn, "paid", "Paid"); payIn.value = d.pay === "paid" ? "paid" : "vol"; card.appendChild(field("Are the officials volunteers or paid?", payIn));
    var payTxt = inp("text", 200, d.pay_text || ""); var payBox = field("The amount, and which board pays how much (IHCC pays nothing)", payTxt); payBox.hidden = payIn.value !== "paid"; card.appendChild(payBox);
    payIn.addEventListener("change", function () { payBox.hidden = payIn.value !== "paid"; });
    card.appendChild(el("h5", "", "Commentators"));
    var comBox = el("div"), coms = []; card.appendChild(comBox);
    card.appendChild(btn("Add a commentator", function () { personRow(comBox, coms, "Commentator", []); }, "secondary"));
    (d.commentators || []).forEach(function (o) { personRow(comBox, coms, "Commentator", [], o); });
    card.appendChild(el("p", "muted small", "If you add no commentator, the form says None."));
    var bcIn = el("select"); opt(bcIn, "", "Choose"); opt(bcIn, "yes", "Yes"); opt(bcIn, "no", "No"); bcIn.value = d.broadcast ? (d.broadcast.yes ? "yes" : "no") : ""; card.appendChild(field("Live broadcast", bcIn));
    var chIn = inp("text", 150, (d.broadcast && d.broadcast.channel) || ""); var chBox = field("Channel of the live broadcast", chIn); chBox.hidden = bcIn.value !== "yes"; card.appendChild(chBox);
    bcIn.addEventListener("change", function () { chBox.hidden = bcIn.value !== "yes"; });

    // Budget
    card.appendChild(el("h4", "", "Budget and prizes"));
    var budIn = inp("text", 400, d.budget || "No cost"); card.appendChild(field("Budget (write the total and each cost and who pays, or No cost)", budIn));
    var przIn = el("textarea"); przIn.maxLength = 400; przIn.value = d.prizes || "One certificate for the winner of each series, given by the boards together. No cash prize."; card.appendChild(field("Prizes (no cash prize)", przIn));

    // Sponsor
    var sp_ = d.sponsor || {}, spType, spName, spAmt, spUse, spRet, spProof;
    if (sp.sponsor) {
      card.appendChild(el("h4", "", "Sponsor"));
      card.appendChild(el("p", "muted small", "The money goes to the IHCC CFO's account. The General Secretary will check with the sponsor or the CFO that it has reached before he approves."));
      spName = inp("text", 120, sp_.name || ""); card.appendChild(field("Sponsor's name", spName, "Full name of the company or the person."));
      spType = el("select"); opt(spType, "", "Choose"); opt(spType, "Company", "Company"); opt(spType, "Individual", "Individual"); spType.value = sp_.type || ""; card.appendChild(field("Company or individual", spType));
      spAmt = inp("text", 200, sp_.amount || ""); card.appendChild(field("How much was given", spAmt, "Write the amount and the currency, for example 5,000 PKR."));
      spUse = el("textarea"); spUse.maxLength = 400; spUse.value = sp_.use || ""; card.appendChild(field("Where the money will be used", spUse, "Write each use on its own, for example Test winner 2,000 PKR, T20 winner 1,500 PKR, officials 500 PKR."));
      spRet = inp("text", 300, sp_.ret || ""); card.appendChild(field("What the sponsor gets in return", spRet, "For example logo, mention of the name, or nothing."));
      spProof = inp("text", 300, sp_.proof || ""); card.appendChild(field("Proof that the sponsor agreed", spProof, "Say where it is, for example a WhatsApp chat or an email."));
    }

    function collect() {
      var o = { name: nameIn.value.trim(), formats: {}, reserve: resIn.value || "", rest: restIn.value.trim(), clash: clashIn.value.trim() || "none", captains: {}, officials: [], commentators: [],
        pay: payIn.value, pay_text: payIn.value === "paid" ? payTxt.value.trim() : "", broadcast: { yes: bcIn.value === "yes", channel: bcIn.value === "yes" ? chIn.value.trim() : "" }, budget: budIn.value.trim(), prizes: przIn.value.trim() };
      if (bcIn.value === "") delete o.broadcast.yes;
      var played = [];
      FORMATS.forEach(function (f) {
        var arr = []; Array.prototype.forEach.call(boxes[f[0]].children, function (r) { var i = r.querySelectorAll("input"); arr.push({ d: i[0].value, t: i[1].value }); });
        if (arr.length) { o.formats[f[0]] = arr; played.push(f[0]); }
      });
      sp.boards.forEach(function (b) { o.captains[b.code] = {}; played.forEach(function (f) { if (capState[b.code][f]) o.captains[b.code][f] = capState[b.code][f]; }); });
      offs.forEach(function (it) { var p = it.get(); if (p) o.officials.push(p); });
      coms.forEach(function (it) { var p = it.get(); if (p) o.commentators.push(p); });
      if (sp.sponsor) o.sponsor = { name: spName.value.trim(), type: spType.value, amount: spAmt.value.trim(), use: spUse.value.trim(), ret: spRet.value.trim(), proof: spProof.value.trim() };
      return o;
    }
    card.appendChild(btn("Save the draft", async function () { await rpc("sp_save", { p_id: sp.id, p_data: collect() }); say("The draft is saved.", false); }, "secondary"));
    card.appendChild(btn("Check and send to the other boards", async function () {
      await rpc("sp_save", { p_id: sp.id, p_data: collect() });
      await rpc("sp_send", { p_id: sp.id });
      await openProp(sp.id, true); say("Sent. The other boards will now read it on their Management page and accept it.", false);
    }));
    return card;
  }

  window.__spLoad = async function (sbx, code, me) {
    sb = sbx; myCode = code;
    var ok = me && (me.role === "director" || me.role === "deputy");
    if (!ok) return;
    if (started && cur) return;
    started = true;
    try { await showList(); } catch (e) { $("spRoot").textContent = ""; say(clean(e), true); }
  };
})();
