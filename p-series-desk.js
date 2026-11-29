(function () {
  "use strict";
  var box = document.getElementById("srBox"), panel = document.getElementById("panel");
  if (!box || !panel) return;
  var mode = box.getAttribute("data-mode"), busy = false, loaded = false;
  var BOARDS = {
    AHCB: "Afghanistan Hand Cricket Board", BHCB: "Bangladesh Hand Cricket Board", BCHCI: "Board of Control for Hand Cricket in India", EHCB: "Emirates Hand Cricket Board",
    EWHCB: "England and Wales Hand Cricket Board", HCAN: "Hand Cricket Association of Nepal", HCA: "Hand Cricket Australia", HCSA: "Hand Cricket South Africa",
    NZHC: "New Zealand Hand Cricket", PHCB: "Pakistan Hand Cricket Board", SLHC: "Sri Lanka Hand Cricket", USAHC: "USA Hand Cricket", GHCF: "German Hand Cricket Federation"
  };
  var FORMATS = [["T20", "T20"], ["ODI", "ODI"], ["Test", "Test"]];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var ST = { sent: "Waiting for the other boards", changes: "A board asked for changes", with_gs: "Waiting for the General Secretary", approved: "Approved", refused: "Refused", lapsed: "Lapsed", withdrawn: "Withdrawn", cancelled: "Cancelled", stopped: "Stopped by the Chairman", declined: "Declined by a board" };
  function ask(q, yes, no) { return window.IHCCDialog ? window.IHCCDialog.ask(q, yes, no) : Promise.resolve(window.confirm(q)); }
  function sb() { return window.__ihccSb; }
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  function clean(m) { return window.IHCCErr.text(m); }
  function when(t) { return new Date(t).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" }) + " PKT"; }
  function fmtDate(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ""); return m ? (parseInt(m[3], 10) + " " + MONTHS[parseInt(m[2], 10) - 1] + " " + m[1]) : ""; }
  function fmtTime(v) { var m = /^(\d{2}):(\d{2})/.exec(v || ""); if (!m) return ""; var h = parseInt(m[1], 10), ap = h >= 12 ? "PM" : "AM"; h = h % 12; if (h === 0) h = 12; return h + ":" + m[2] + " " + ap; }
  function listText(a) { return a.length <= 1 ? (a[0] || "") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
  function say(t, err) {
    var s = document.getElementById("status"); if (!s) return;
    s.textContent = t || ""; s.hidden = !t; s.className = "msg" + (err ? " err" : ""); if (t) s.focus();
  }
  var uid = 0;
  function field(label, ctl) {
    var d = el("div", null, "fieldrow"), id = "sr" + (++uid), l = el("label", label); ctl.id = id; l.setAttribute("for", id); d.appendChild(l); d.appendChild(ctl); return d;
  }
  function btn(text, fn, cls, aria) {
    var b = el("button", text, cls || ""); b.type = "button"; if (aria) b.setAttribute("aria-label", aria);
    b.addEventListener("click", function () { if (busy) return; busy = true; Promise.resolve().then(fn).catch(function (e) { say(clean(e && e.message), true); }).then(function () { busy = false; }); });
    return b;
  }
  async function rpc(name, args) { var r = await sb().rpc(name, args || {}); if (r.error) throw r.error; return r.data; }
  function pf(p) { return "Display name: " + p.display_name + ".. Real name: " + p.real_name + ".."; }
  function who(o) { return pf(o) + (o.board === "outside" ? (o.org ? " (" + o.org + ")" : "") : " (" + (BOARDS[o.board] || o.board) + ")"); }
  function line(ul, label, value) { ul.appendChild(el("li", label + ": " + value)); }

  function summary(sp) {
    var d = sp.data || {}, ul = el("ul");
    line(ul, "Series name", d.name || sp.name || "");
    line(ul, "Code", sp.code);
    line(ul, "Boards", listText(sp.boards.map(function (b) { return b.display + (b.role === "proposer" ? " (proposer)" : ""); })));
    line(ul, "Accepted by", sp.boards.filter(function (b) { return b.accepted; }).map(function (b) { return b.display; }).join(", ") || "No board yet");
    ordered(d.formats).forEach(function (f) {
      var ms = (d.formats && d.formats[f[0]]) || [];
      line(ul, f[1] + " series", ms.length ? ms.length + (ms.length === 1 ? " match. " : " matches. ") + ms.map(function (m, i) { return "Match " + (i + 1) + ": " + fmtDate(m.d) + ", " + fmtTime(m.t); }).join(". ") + "." : "Not played");
    });
    line(ul, "Reserve date", d.reserve ? fmtDate(d.reserve) : "None");
    line(ul, "Rest days", d.rest || "None");
    line(ul, "Clash with IHCC events", d.clash || "none");
    sp.boards.forEach(function (b) {
      var c = (d.captains && d.captains[b.code]) || {}, parts = [];
      FORMATS.forEach(function (f) { if (c[f[0]]) parts.push(f[1] + " " + pf(c[f[0]])); });
      line(ul, "Captains of " + b.display, parts.join(" ") || "Not chosen");
    });
    line(ul, "Officials", (d.officials || []).map(who).join(" ") || "None");
    line(ul, "Officials are", d.pay === "paid" ? "Paid. " + (d.pay_text || "") : "Volunteers. No cost");
    line(ul, "Commentators", (d.commentators || []).map(who).join(" ") || "None");
    line(ul, "Live broadcast", d.broadcast && d.broadcast.yes ? "Yes. Channel: " + d.broadcast.channel : "No");
    line(ul, "Budget", d.budget || "");
    line(ul, "Prizes", d.prizes || "");
    if (sp.sponsor) {
      var s = d.sponsor || {};
      line(ul, "Sponsor", (s.name || "") + (s.type ? " (" + s.type + ")" : ""));
      line(ul, "Amount given", s.amount || ""); line(ul, "Where the money will be used", s.use || "");
      line(ul, "What the sponsor gets in return", s.ret || ""); line(ul, "Proof that the sponsor agreed", s.proof || "");
    } else line(ul, "Sponsor", "No sponsor");
    return ul;
  }

  function ordered(fm) {
    var first = function (f) { var a = (fm && fm[f[0]]) || []; return a.length ? a.map(function (m) { return m.d + " " + m.t; }).sort()[0] : null; };
    return FORMATS.filter(function (f) { return first(f); }).sort(function (a, b) { var x = first(a), y = first(b); return x < y ? -1 : x > y ? 1 : 0; });
  }
  function announcement(sp) {
    var d = sp.data || {}, L = [], names = function (a) { return (a || []).map(function (o) { return "• " + who(o); }); };
    L.push("International Hand Cricket Council (IHCC)", "Official Notification: Series Approved", "");
    L.push("The General Secretary has approved the following series" + (sp.decided_at ? " on " + fmtDate(new Date(sp.decided_at).toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" })) : "") + ". Series code: " + sp.code + ".", "");
    L.push("Series: " + (d.name || sp.name || ""));
    L.push("Boards: " + listText(sp.boards.map(function (b) { return b.display; })) + ".", "");
    L.push("Schedule (Pakistan time, PKT):");
    ordered(d.formats).forEach(function (f) {
      var ms = (d.formats && d.formats[f[0]]) || [];
      L.push(f[1] + " series, " + ms.length + (ms.length === 1 ? " match:" : " matches:"));
      ms.forEach(function (m, i) { L.push("• Match " + (i + 1) + ": " + fmtDate(m.d) + ", " + fmtTime(m.t) + "."); });
    });
    L.push("Reserve date: " + (d.reserve ? fmtDate(d.reserve) : "None") + ".");
    if (d.rest) L.push("Rest days: " + d.rest + ".");
    L.push("", "Captains:");
    sp.boards.forEach(function (b) {
      var c = (d.captains && d.captains[b.code]) || {}, same = true, first = null, played = ordered(d.formats).filter(function (f) { return c[f[0]]; });
      played.forEach(function (f) { if (first && pf(c[f[0]]) !== first) same = false; first = first || pf(c[f[0]]); });
      if (!played.length) return;
      if (same) L.push("• " + b.display + ", " + listText(played.map(function (f) { return f[1]; })) + ": " + first);
      else played.forEach(function (f) { L.push("• " + b.display + ", " + f[1] + ": " + pf(c[f[0]])); });
    });
    L.push("", "Officials:"); names(d.officials).forEach(function (x) { L.push(x); });
    L.push(d.pay === "paid" ? "The officials are paid. " + (d.pay_text || "") : "The officials are volunteers. No cost.");
    L.push("", "Commentators:"); if ((d.commentators || []).length) names(d.commentators).forEach(function (x) { L.push(x); }); else L.push("None.");
    L.push("", "Live broadcast: " + (d.broadcast && d.broadcast.yes ? "Yes. Channel: " + d.broadcast.channel + "." : "No."));
    L.push("Prizes: " + (d.prizes || "None") + (/[.]$/.test(d.prizes || "") ? "" : "."));
    if (sp.sponsor && d.sponsor && d.sponsor.name) L.push("Sponsor: " + d.sponsor.name + ".");
    L.push("", "Each format is a separate series with its own winner. The captain of each board sends the playing ten before every match. All matches are played under the IHCC Constitution, the Rule Book and the Playing Regulations.", "", "General Secretary", "International Hand Cricket Council (IHCC)");
    return L.join("\n");
  }

  async function list() {
    box.textContent = "";
    var rows = await rpc("gs_series_list");
    var pend = rows.filter(function (x) { return x.status === "with_gs" && x.first_match_ts; });
    if (pend.length) {
      var soon = pend.map(function (x) { return new Date(x.first_match_ts).getTime() - 2 * 864e5; }).sort(function (a, b) { return a - b; })[0];
      var pb = el("p", pend.length + (pend.length === 1 ? " proposal is" : " proposals are") + " waiting for the General Secretary. The nearest decision must be made before " + when(soon) + ". After that the proposal is refused automatically.", "msg");
      pb.setAttribute("role", "status"); box.appendChild(pb);
    }
    if (window.__deskNavBadge) window.__deskNavBadge("srH", pend.length ? pend.length + " waiting" : "");
    var ul = el("ul");
    rows.forEach(function (x) {
      var li = el("li", (x.name || "Unnamed series") + " (" + x.code + "): " + ST[x.status] + ". " + x.boards + ". " + (x.sponsor ? "With a sponsor. " : "") + (x.first_match_ts ? "First match " + when(x.first_match_ts) + "." : "") + (x.decision_note ? " Note: " + x.decision_note : ""));
      li.appendChild(document.createTextNode(" "));
      li.appendChild(btn("Open", function () { return open(x.id); }, "alt", "Open the series " + (x.name || "Unnamed series") + ", " + x.code));
      ul.appendChild(li);
    });
    if (!rows.length) ul.appendChild(el("li", "No series proposal has reached this stage yet."));
    box.appendChild(ul);
    box.appendChild(btn("Reload the list", list, "alt"));
  }

  async function open(id) {
    var sp = await rpc("gs_series_get", { p_id: id }), warns = [];
    if (sp.status === "with_gs") { try { warns = await rpc("gs_series_warnings", { p_id: id }); } catch (e) { warns = []; } }
    box.textContent = "";
    box.appendChild(btn("Back to the list", list, "alt"));
    var h = el("h3", (sp.name || "Unnamed series") + " (" + sp.code + ")"); h.tabIndex = -1; box.appendChild(h);
    box.appendChild(el("p", "Status: " + ST[sp.status] + "." + (sp.decision_note ? " Note: " + sp.decision_note : "")));
    if (sp.status === "with_gs" && sp.first_match_ts) box.appendChild(el("p", "You must decide before " + when(new Date(sp.first_match_ts).getTime() - 2 * 864e5) + ". After that the proposal is refused automatically."));
    if (sp.edited_at) box.appendChild(el("p", "The General Secretary changed this series on " + when(sp.edited_at) + ". The History below says what was changed and why."));
    if (warns && warns.length) {
      box.appendChild(el("h4", "Check before you approve"));
      var wu = el("ul"); warns.forEach(function (w) { wu.appendChild(el("li", w)); }); box.appendChild(wu);
    }
    box.appendChild(summary(sp));
    var note = document.createElement("input"); note.type = "text"; note.maxLength = 400; note.autocomplete = "off";
    if (mode === "gs" && sp.status === "with_gs") {
      var tick = null;
      if (sp.sponsor) {
        var wrap = el("div", null, "fieldrow"), cb = document.createElement("input"); cb.type = "checkbox"; cb.id = "srTick";
        var l = el("label", "I have confirmed that the sponsor's money has reached the IHCC account"); l.setAttribute("for", "srTick"); wrap.appendChild(cb); wrap.appendChild(l); box.appendChild(wrap); tick = cb;
      }
      box.appendChild(field("Note. Needed to refuse (5 to 400 characters). Optional to approve", note));
      box.appendChild(btn("Approve the series", async function () {
        await rpc("gs_series_decide", { p_id: sp.id, p_approve: true, p_note: note.value, p_sponsor_ok: tick ? tick.checked : false });
        await open(sp.id); say("Approved. Announce it within twenty-four hours and tell the CEO.");
      }));
      box.appendChild(btn("Refuse the series", async function () {
        await rpc("gs_series_decide", { p_id: sp.id, p_approve: false, p_note: note.value, p_sponsor_ok: false });
        await open(sp.id); say("Refused. The reason is on the record.");
      }, "alt"));
    }
    if (mode === "gs" && sp.status === "approved" && sp.win_end >= new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" })) {
      var edHost = el("div");
      box.appendChild(el("p", "You may make a small change in this series: a date or a time, the officials, the commentators, the captains, the broadcast, the prizes. You may not change the boards or the formats."));
      box.appendChild(btn("Change this series", async function () { await editor(sp, edHost); }, "alt"));
      box.appendChild(edHost);
    }
    if (mode === "gs" && sp.status === "approved") {
      box.appendChild(el("p", "If a board has told you that this series must be cancelled, write the reason and cancel it. This cannot be undone."));
      box.appendChild(field("Reason for cancelling (5 to 400 characters)", note));
      box.appendChild(btn("Cancel the series", async function () {
        if (!(await ask("Cancel this series? This cannot be undone.", "Yes, cancel the series", "No, keep it"))) return;
        await rpc("gs_series_cancel", { p_id: sp.id, p_note: note.value }); await open(sp.id); say("The series is cancelled.");
      }, "alt"));
    }
    if (mode === "ch" && (sp.status === "with_gs" || sp.status === "approved")) {
      box.appendChild(el("p", "Emergency power: you may stop this series. The Directors confirm it within fourteen days."));
      box.appendChild(field("Reason for stopping (5 to 400 characters)", note));
      box.appendChild(btn("Stop the series", async function () {
        if (!(await ask("Stop this series? The Directors must confirm this within fourteen days.", "Yes, stop the series", "No, keep it"))) return;
        await rpc("chairman_series_stop", { p_id: sp.id, p_note: note.value }); await open(sp.id); say("The series is stopped. Tell the Directors.");
      }, "alt"));
    }
    if (sp.status === "approved") {
      var ta = document.createElement("textarea"); ta.readOnly = true; ta.value = announcement(sp); ta.rows = 14; ta.style.width = "100%";
      box.appendChild(el("h4", "Official announcement"));
      box.appendChild(el("p", "Copy this notification and send it in the Main Group, the public channel and the Match Operations group."));
      box.appendChild(field("Announcement text", ta));
      box.appendChild(btn("Copy the announcement", async function () {
        try { await navigator.clipboard.writeText(ta.value); } catch (e) { ta.focus(); ta.select(); try { document.execCommand("copy"); } catch (e2) {} }
        say("Copied. Send it in the Main Group, the public channel and the Match Operations group.");
      }));
    }
    var lg = el("h4", "History"); box.appendChild(lg); var lu = el("ul");
    (sp.log || []).forEach(function (x) { lu.appendChild(el("li", when(x.at) + ": " + x.action + (x.detail && x.detail.note ? ". " + x.detail.note : "") + (x.detail && x.detail.why ? ". " + x.detail.why : ""))); });
    box.appendChild(lu); h.focus();
  }

  // ---------- General Secretary: small changes in an approved series ----------
  var squadCache = {};
  async function squadOf(code) {
    if (squadCache[code]) return squadCache[code];
    var a = [];
    try { var r = await sb().rpc("public_board_page", { p_board: code }); if (!r.error && r.data && r.data.open) a = r.data.squad || []; } catch (e) { a = []; }
    squadCache[code] = a; return a;
  }
  function inp(type, max, val) { var i = document.createElement("input"); i.type = type; if (max) i.maxLength = max; if (val != null) i.value = val; if (type === "text") i.autocomplete = "off"; return i; }
  function opt(sel, v, t) { var o = el("option", t); o.value = v; sel.appendChild(o); return o; }
  function pLabel(p) { return (p.position ? p.position + ". " : "") + p.display_name + " (" + p.real_name + ")"; }
  function peopleEditor(host, title, arr, banned) {
    var wrap = el("div"), list = el("div"), add = el("div");
    host.appendChild(el("h5", title)); wrap.appendChild(list); wrap.appendChild(add); host.appendChild(wrap);
    function draw() {
      list.textContent = "";
      if (!arr.length) list.appendChild(el("p", "None."));
      arr.forEach(function (o, i) {
        var row = el("p", (i + 1) + ". " + who(o) + " ");
        row.appendChild(btn("Remove", function () { arr.splice(i, 1); draw(); }, "alt", "Remove " + o.display_name + " from the " + title.toLowerCase()));
        list.appendChild(row);
      });
    }
    draw();
    var bsel = document.createElement("select"); opt(bsel, "", "Choose the board of the new person");
    Object.keys(BOARDS).forEach(function (c) { if (c !== "GHCF" && banned.indexOf(c) < 0) opt(bsel, c, BOARDS[c]); }); opt(bsel, "outside", "Not in a squad (write the names)");
    add.appendChild(field("Add to " + title.toLowerCase() + ": board", bsel));
    var psel = document.createElement("select"), pw = field("Add to " + title.toLowerCase() + ": person", psel); pw.hidden = true; add.appendChild(pw);
    var d1 = inp("text", 80), d2 = inp("text", 80), og = inp("text", 100), man = el("div"); man.hidden = true;
    man.appendChild(field("Display name", d1)); man.appendChild(field("Real name", d2)); man.appendChild(field("Board or group of this person (or leave empty)", og)); add.appendChild(man);
    var people = [];
    bsel.addEventListener("change", async function () {
      var out = bsel.value === "outside"; man.hidden = !out; pw.hidden = out || !bsel.value; psel.textContent = ""; opt(psel, "", "Choose"); people = [];
      if (bsel.value && !out) { people = await squadOf(bsel.value); people.forEach(function (p, n) { opt(psel, String(n), pLabel(p)); }); if (!people.length) opt(psel, "", "The squad of this board is not open"); }
    });
    add.appendChild(btn("Add this person to the " + title.toLowerCase(), function () {
      if (!bsel.value) throw new Error("Choose the board of the person first.");
      if (bsel.value === "outside") {
        var a = d1.value.trim(), b = d2.value.trim(); if (!a || !b) throw new Error("Write the display name and the real name.");
        arr.push({ display_name: a, real_name: b, board: "outside", org: og.value.trim() }); d1.value = ""; d2.value = ""; og.value = "";
      } else {
        if (psel.value === "" || !people[+psel.value]) throw new Error("Choose the person from the list.");
        var p = people[+psel.value]; arr.push({ display_name: p.display_name, real_name: p.real_name, board: bsel.value });
      }
      draw();
    }, "alt"));
  }
  async function editor(sp, host) {
    host.textContent = "";
    var d = JSON.parse(JSON.stringify(sp.data || {})), codes = sp.boards.map(function (b) { return b.code; });
    host.appendChild(el("h4", "Change the series"));
    host.appendChild(el("p", "Change only what is needed, then write the reason and save. No mail is sent. The Series page shows that the series was changed. If you announced the old details, announce the change too."));
    var nameIn = inp("text", 120, d.name || sp.name || ""); host.appendChild(field("Series name", nameIn));
    var fm = {};
    FORMATS.forEach(function (f) {
      var ms = (d.formats && d.formats[f[0]]) || []; if (!ms.length) return;
      var arr = ms.map(function (m) { return { d: m.d, t: m.t }; }), wrap = el("div"); fm[f[0]] = arr;
      host.appendChild(el("h5", f[1] + " matches (PKT)")); host.appendChild(wrap);
      function draw() {
        wrap.textContent = "";
        arr.forEach(function (m, i) {
          var di = inp("date", 0, m.d), ti = inp("time", 0, m.t);
          di.addEventListener("change", function () { m.d = di.value; }); ti.addEventListener("change", function () { m.t = ti.value; });
          wrap.appendChild(field(f[1] + " match " + (i + 1) + ": date", di)); wrap.appendChild(field(f[1] + " match " + (i + 1) + ": time", ti));
          if (arr.length > 1) wrap.appendChild(btn("Remove " + f[1] + " match " + (i + 1), function () { arr.splice(i, 1); draw(); }, "alt"));
        });
      }
      draw();
      host.appendChild(btn("Add a " + f[1] + " match", function () { if (arr.length < 9) { arr.push({ d: "", t: arr.length ? arr[arr.length - 1].t : "21:00" }); draw(); } }, "alt"));
    });
    var resIn = inp("date", 0, d.reserve || ""); host.appendChild(field("Reserve date (empty for none)", resIn));
    var restIn = inp("text", 200, d.rest || ""); host.appendChild(field("Rest days", restIn));
    var clashIn = inp("text", 200, d.clash || "none"); host.appendChild(field("Clash with IHCC events", clashIn));
    host.appendChild(el("h5", "Captains"));
    var caps = JSON.parse(JSON.stringify(d.captains || {}));
    for (var bi = 0; bi < sp.boards.length; bi++) {
      var b = sp.boards[bi], top = (await squadOf(b.code)).filter(function (p) { return p.position <= 12; });
      Object.keys(fm).forEach(function (fk) {
        var cur = caps[b.code] && caps[b.code][fk], sel = document.createElement("select");
        opt(sel, "keep", "Keep the present captain" + (cur ? ": " + cur.display_name : ""));
        top.forEach(function (p, n) { opt(sel, String(n), pLabel(p)); });
        (function (bc, fkey, tp, s) { s.addEventListener("change", function () { if (s.value === "keep") return; caps[bc] = caps[bc] || {}; caps[bc][fkey] = { display_name: tp[+s.value].display_name, real_name: tp[+s.value].real_name }; }); })(b.code, fk, top, sel);
        host.appendChild(field(b.display + ": captain for " + fk, sel));
      });
    }
    var offs = (d.officials || []).slice(), coms = (d.commentators || []).slice();
    peopleEditor(host, "Officials", offs, codes); peopleEditor(host, "Commentators", coms, []);
    var payIn = document.createElement("select"); opt(payIn, "vol", "Volunteers. No cost."); opt(payIn, "paid", "Paid"); payIn.value = d.pay === "paid" ? "paid" : "vol"; host.appendChild(field("Are the officials volunteers or paid?", payIn));
    var payTxt = inp("text", 200, d.pay_text || ""); host.appendChild(field("If paid: the amount and who pays", payTxt));
    var bcIn = document.createElement("select"); opt(bcIn, "no", "No live broadcast"); opt(bcIn, "yes", "Live broadcast"); bcIn.value = d.broadcast && d.broadcast.yes ? "yes" : "no"; host.appendChild(field("Live broadcast", bcIn));
    var chIn = inp("text", 150, (d.broadcast && d.broadcast.channel) || ""); host.appendChild(field("Channel of the live broadcast", chIn));
    var budIn = inp("text", 400, d.budget || ""); host.appendChild(field("Budget", budIn));
    var przIn = document.createElement("textarea"); przIn.maxLength = 400; przIn.value = d.prizes || ""; host.appendChild(field("Prizes", przIn));
    var why = inp("text", 400); host.appendChild(field("Reason for the change (5 to 400 characters)", why));
    host.appendChild(btn("Save the changes", async function () {
      var nw = { name: nameIn.value.trim(), formats: {}, reserve: resIn.value || "", rest: restIn.value.trim(), clash: clashIn.value.trim() || "none", captains: caps, officials: offs, commentators: coms,
        pay: payIn.value, pay_text: payIn.value === "paid" ? payTxt.value.trim() : "", broadcast: { yes: bcIn.value === "yes", channel: bcIn.value === "yes" ? chIn.value.trim() : "" }, budget: budIn.value.trim(), prizes: przIn.value.trim() };
      Object.keys(fm).forEach(function (fk) { nw.formats[fk] = fm[fk].map(function (m) { return { d: m.d, t: m.t }; }); });
      var send = {}, n = 0;
      Object.keys(nw).forEach(function (k) { if (JSON.stringify(nw[k]) !== JSON.stringify(d[k])) { send[k] = nw[k]; n += 1; } });
      if (!n) throw new Error("You have not changed anything.");
      await rpc("gs_series_edit", { p_id: sp.id, p_data: send, p_note: why.value });
      await open(sp.id); say("Saved. The Series page shows the change. The announcement text above is updated. If you announced the old details, announce the change too.");
    }));
    host.appendChild(btn("Close without saving", function () { host.textContent = ""; }, "alt"));
    var hh = host.querySelector("h4"); if (hh) { hh.tabIndex = -1; hh.focus(); }
  }

  function tryList() {
    return list().catch(function (e) {
      loaded = false; box.textContent = "";
      if (window.IHCCLoad && window.IHCCLoad.isNetwork(e)) {
        var line = el("p"); box.appendChild(line);
        window.IHCCLoad.failure(line, "The series list could not be loaded.", "loading the series list", function () { box.textContent = ""; loaded = true; tryList(); });
      } else box.appendChild(el("p", clean(e && e.message)));
    });
  }
  function go() {
    if (panel.hidden || loaded) return; loaded = true;
    tryList();
  }
  new MutationObserver(go).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
  go();
})();
