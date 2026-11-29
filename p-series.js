(function () {
  var API = "https://krkrpcnovdobnscknfnw.supabase.co/rest/v1/rpc/public_board_page";
  var KEY = "sb_publishable_ZUJcEJgLgksBWY5Y3NUdKQ_xNIvs6t4";
  var BOARDS = [
    ["AHCB", "Afghanistan Hand Cricket Board"], ["BHCB", "Bangladesh Hand Cricket Board"], ["BCHCI", "Board of Control for Hand Cricket in India"],
    ["EHCB", "Emirates Hand Cricket Board"], ["EWHCB", "England and Wales Hand Cricket Board"], ["HCAN", "Hand Cricket Association of Nepal"],
    ["HCA", "Hand Cricket Australia"], ["HCSA", "Hand Cricket South Africa"], ["NZHC", "New Zealand Hand Cricket"],
    ["PHCB", "Pakistan Hand Cricket Board"], ["SLHC", "Sri Lanka Hand Cricket"], ["USAHC", "USA Hand Cricket"]
  ];
  var FORMATS = [["T20", "T20", "21:30"], ["ODI", "ODI", "21:15"], ["Test", "Test", "21:15"]];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var ROLE_TXT = { director: "Team Director", deputy: "Deputy Director", media: "Media Manager" };
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  function fr(labelText, control, id) { var d = el("div", null, "fr"), l = el("label", labelText); control.id = id; l.setAttribute("for", id); d.appendChild(l); d.appendChild(control); return d; }
  function opt(sel, value, text) { var o = el("option", text); o.value = value; sel.appendChild(o); return o; }
  var uid = 0; function nid(p) { uid += 1; return p + uid; }
  function say(t, err) { var m = $("spMsg"); m.textContent = t || ""; m.hidden = !t; m.className = "msg" + (err ? " err" : ""); if (t) m.focus(); }
  function fmtDate(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ""); return m ? (parseInt(m[3], 10) + " " + MONTHS[parseInt(m[2], 10) - 1] + " " + m[1]) : ""; }
  function fmtTime(v) { var m = /^(\d{2}):(\d{2})$/.exec(v || ""); if (!m) return ""; var h = parseInt(m[1], 10), ap = h >= 12 ? "PM" : "AM"; h = h % 12; if (h === 0) h = 12; return h + ":" + m[2] + " " + ap; }
  function today() { var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; }; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); }
  function bname(code) { for (var i = 0; i < BOARDS.length; i++) if (BOARDS[i][0] === code) return BOARDS[i][1]; return code; }
  function listText(a) { return a.length <= 1 ? (a[0] || "") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }

  var cache = {};
  async function getBoard(code) {
    if (cache[code] !== undefined) return cache[code];
    var d = null;
    try {
      var r = await fetch(API, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify({ p_board: code }) });
      var j = await r.json(); if (j && j.open) d = j;
    } catch (e) { d = null; }
    cache[code] = d; return d;
  }

  // A person picker: a list of people plus "Someone else", where the names are typed.
  function picker(label, people, allowNone) {
    var box = el("div", null, "fr"), sel = document.createElement("select"), id = nid("pk");
    var l = el("label", label); l.setAttribute("for", id); sel.id = id; box.appendChild(l); box.appendChild(sel);
    opt(sel, "", "Choose");
    if (allowNone) opt(sel, "none", "None");
    (people || []).forEach(function (p, n) { opt(sel, "p" + n, (p.position ? p.position + ". " : "") + p.display_name + " (" + p.real_name + ")" + (p.role && ROLE_TXT[p.role] ? ", " + ROLE_TXT[p.role] : "")); });
    opt(sel, "other", "Someone else (write the names)");
    var man = el("div"); man.hidden = true;
    var d1 = document.createElement("input"), d2 = document.createElement("input"); d1.type = "text"; d2.type = "text"; d1.maxLength = 80; d2.maxLength = 80;
    man.appendChild(fr("Display name", d1, nid("dn"))); man.appendChild(fr("Real name", d2, nid("rn"))); box.appendChild(man);
    sel.addEventListener("change", function () { man.hidden = sel.value !== "other"; });
    return {
      el: box, sel: sel,
      get: function () {
        if (!sel.value) return null;
        if (sel.value === "none") return { none: true };
        if (sel.value === "other") { var a = d1.value.trim(), b = d2.value.trim(); return (a && b) ? { display_name: a, real_name: b } : null; }
        return people[parseInt(sel.value.slice(1), 10)];
      },
      setPeople: function (np) { people = np || []; var cur = sel.value; sel.textContent = ""; opt(sel, "", "Choose"); if (allowNone) opt(sel, "none", "None"); people.forEach(function (p, n) { opt(sel, "p" + n, (p.position ? p.position + ". " : "") + p.display_name + " (" + p.real_name + ")" + (p.role && ROLE_TXT[p.role] ? ", " + ROLE_TXT[p.role] : "")); }); opt(sel, "other", "Someone else (write the names)"); man.hidden = true; }
    };
  }
  function pf(p) { return "Display name: " + p.display_name + ".. Real name: " + p.real_name + ".." + (p.role && ROLE_TXT[p.role] ? " " + ROLE_TXT[p.role] + ".." : ""); }

  var S = null; // state of the form after the boards are loaded
  var sponsorSel = $("sponsor");
  sponsorSel.addEventListener("change", function () {
    $("sponsorYes").hidden = sponsorSel.value !== "yes";
    $("boardsSec").hidden = sponsorSel.value !== "no";
    if (sponsorSel.value !== "no") { $("rest").hidden = true; $("outSec").hidden = true; }
    if (sponsorSel.value === "no") $("bd1").focus();
  });
  ["bd1", "bd2", "bd3", "bd4"].forEach(function (id, n) {
    var s = $(id); opt(s, "", n < 2 ? "Choose" : "None");
    BOARDS.forEach(function (b) { opt(s, b[0], b[1]); });
  });

  $("loadBtn").addEventListener("click", async function () {
    var codes = ["bd1", "bd2", "bd3", "bd4"].map(function (i) { return $(i).value; }).filter(function (v) { return v; });
    if (codes.length < 2) { say("Please choose at least two boards.", true); return; }
    var seen = {}; for (var i = 0; i < codes.length; i++) { if (seen[codes[i]]) { say("The same board is chosen twice. Please choose different boards.", true); return; } seen[codes[i]] = 1; }
    say("Loading the boards.", false);
    var data = {}; for (var k = 0; k < codes.length; k++) data[codes[k]] = await getBoard(codes[k]);
    say("");
    build(codes, data);
  });

  function build(codes, data) {
    var rest = $("rest"); rest.textContent = ""; $("outSec").hidden = true; rest.hidden = false;
    var noData = codes.filter(function (c) { return !data[c]; });
    S = { codes: codes, data: data, leaders: {}, top12: {}, squad: {} };
    codes.forEach(function (c) {
      var d = data[c] || {};
      S.leaders[c] = (d.leaders || []).filter(function (l) { return l.role === "director" || l.role === "deputy"; });
      S.squad[c] = d.squad || [];
      S.top12[c] = (d.squad || []).filter(function (p) { return p.position <= 12; });
    });
    var sec;
    if (noData.length) { sec = el("p", "The page of " + listText(noData.map(bname)) + " is not open yet, so its names are not listed. For that board you can still choose \"Someone else\" and write the names.", "msg"); rest.appendChild(sec); }

    // Part 1
    var s1 = el("section"); s1.setAttribute("aria-labelledby", "h-p1"); var h = el("h2", "Step 3: Series and boards"); h.id = "h-p1"; s1.appendChild(h);
    var nameIn = document.createElement("input"); nameIn.type = "text"; nameIn.maxLength = 120;
    var labels = codes.map(function (c) { return (data[c] && data[c].join_label) || bname(c); });
    nameIn.value = labels.join(" vs ") + " Hand Cricket Series " + new Date().getFullYear();
    s1.appendChild(fr("Series name", nameIn, "f-name"));
    var subIn = document.createElement("input"); subIn.type = "date"; subIn.value = today();
    s1.appendChild(fr("Date of submission", subIn, "f-sub"));
    var propBoard = document.createElement("select"); codes.forEach(function (c) { opt(propBoard, c, bname(c)); });
    s1.appendChild(fr("Which board proposed the series?", propBoard, "f-pb"));
    var propPick = picker("Who proposed it (Director or Deputy Director)?", S.leaders[codes[0]]);
    s1.appendChild(propPick.el);
    propBoard.addEventListener("change", function () { propPick.setPeople(S.leaders[propBoard.value]); renderAcc(); });
    var propDate = document.createElement("input"); propDate.type = "date"; s1.appendChild(fr("Date it was proposed", propDate, "f-pd"));
    var accBox = el("div"); s1.appendChild(accBox); var accs = [];
    function renderAcc() {
      accBox.textContent = ""; accs = [];
      codes.filter(function (c) { return c !== propBoard.value; }).forEach(function (c) {
        var fs = el("fieldset"), lg = el("legend", "Accepted by " + bname(c)); fs.appendChild(lg);
        var p = picker("Who accepted (Director or Deputy Director)?", S.leaders[c]); fs.appendChild(p.el);
        var di = document.createElement("input"); di.type = "date"; fs.appendChild(fr("Date it was accepted", di, nid("ad")));
        accBox.appendChild(fs); accs.push({ code: c, p: p, d: di });
      });
    }
    renderAcc();
    var sendBox = el("div"); var sendFs = el("fieldset"); sendFs.appendChild(el("legend", "Who sends the form to the General Secretary from each board")); sendBox.appendChild(sendFs); s1.appendChild(sendBox);
    var senders = {}; codes.forEach(function (c) { senders[c] = picker(bname(c) + ": sent by", S.leaders[c]); sendFs.appendChild(senders[c].el); });
    rest.appendChild(s1);

    // Part 2 and 3
    var s2 = el("section"); s2.setAttribute("aria-labelledby", "h-p2"); var h2 = el("h2", "Step 4: Formats and schedule (times in PKT)"); h2.id = "h-p2"; s2.appendChild(h2);
    s2.appendChild(el("p", "Choose how many matches are played in each format. Choose 0 for a format that is not played. Each format is a separate series with its own winner."));
    var counts = {}, schedBox = {};
    FORMATS.forEach(function (f) {
      var sel = document.createElement("select"); for (var n = 0; n <= 9; n++) opt(sel, String(n), String(n)); counts[f[0]] = sel;
      s2.appendChild(fr(f[1] + " series: number of matches", sel, "f-c-" + f[0]));
      var box = el("div"); schedBox[f[0]] = box; s2.appendChild(box);
      sel.addEventListener("change", function () {
        var want = parseInt(sel.value, 10), have = box.querySelectorAll(".row");
        while (box.querySelectorAll(".row").length > want) box.removeChild(box.lastChild);
        for (var i = box.querySelectorAll(".row").length; i < want; i++) {
          var r = el("div", null, "row"), di = document.createElement("input"), ti = document.createElement("input"); di.type = "date"; ti.type = "time"; ti.value = f[2];
          r.appendChild(fr(f[1] + " match " + (i + 1) + ": date", di, nid("md"))); r.appendChild(fr(f[1] + " match " + (i + 1) + ": time (PKT)", ti, nid("mt"))); box.appendChild(r);
        }
        syncCaptains();
      });
    });
    var restIn = document.createElement("input"); restIn.type = "text"; restIn.maxLength = 200; s2.appendChild(fr("Rest days (write the dates, or leave empty for none)", restIn, "f-rest"));
    var resIn = document.createElement("input"); resIn.type = "date"; s2.appendChild(fr("Reserve date (leave empty for none)", resIn, "f-res"));
    var clashIn = document.createElement("input"); clashIn.type = "text"; clashIn.maxLength = 200; clashIn.value = "none"; s2.appendChild(fr("Clash with IHCC events", clashIn, "f-clash"));
    rest.appendChild(s2);

    // Part 4
    var s3 = el("section"); s3.setAttribute("aria-labelledby", "h-p4"); var h3 = el("h2", "Step 5: Captains"); h3.id = "h-p4"; s3.appendChild(h3);
    s3.appendChild(el("p", "Choose the captain of each board for each format that is played. The list shows the first twelve of the squad."));
    var caps = {}; var capBox = {};
    codes.forEach(function (c) {
      var fs = el("fieldset"); fs.appendChild(el("legend", bname(c))); caps[c] = {}; capBox[c] = {};
      FORMATS.forEach(function (f) { var p = picker("Captain for " + f[1], S.top12[c]); caps[c][f[0]] = p; var w = el("div"); w.appendChild(p.el); w.hidden = true; capBox[c][f[0]] = w; fs.appendChild(w); });
      s3.appendChild(fs);
    });
    function syncCaptains() { codes.forEach(function (c) { FORMATS.forEach(function (f) { capBox[c][f[0]].hidden = parseInt(counts[f[0]].value, 10) === 0; }); }); }
    rest.appendChild(s3);

    // Part 5
    var s4 = el("section"); s4.setAttribute("aria-labelledby", "h-p5"); var h4 = el("h2", "Step 6: Officials and broadcast"); h4.id = "h-p5"; s4.appendChild(h4);
    s4.appendChild(el("p", "Add at least two officials. An official must not belong to a board that plays in this series."));
    var offBox = el("div"), offs = [];
    function personRow(parent, list, kind) {
      var r = el("div", null, "row"), bsel = document.createElement("select"); opt(bsel, "", "Choose the board of this person"); BOARDS.forEach(function (b) { opt(bsel, b[0], b[1]); }); opt(bsel, "outside", "Not in a squad (write the names)");
      r.appendChild(fr(kind + ": board", bsel, nid("ob")));
      var pk = picker(kind + ": person", []); r.appendChild(pk.el);
      var org = document.createElement("input"); org.type = "text"; org.maxLength = 100; var orgBox = fr(kind + ": board or group of this person (write it, or leave empty)", org, nid("og")); orgBox.hidden = true; r.appendChild(orgBox);
      var item = { sel: bsel, pk: pk, org: org, row: r };
      bsel.addEventListener("change", async function () {
        orgBox.hidden = bsel.value !== "outside";
        if (bsel.value && bsel.value !== "outside") { var d = await getBoard(bsel.value); pk.setPeople(d ? d.squad : []); } else { pk.setPeople([]); if (bsel.value === "outside") { pk.sel.value = "other"; pk.sel.dispatchEvent(new Event("change")); } }
      });
      var rm = el("button", "Remove this " + kind.toLowerCase()); rm.type = "button"; rm.addEventListener("click", function () { parent.removeChild(r); list.splice(list.indexOf(item), 1); });
      r.appendChild(rm); parent.appendChild(r); list.push(item); return item;
    }
    s4.appendChild(offBox);
    var addOff = el("button", "Add an official"); addOff.type = "button"; addOff.addEventListener("click", function () { personRow(offBox, offs, "Official"); }); s4.appendChild(addOff);
    personRow(offBox, offs, "Official"); personRow(offBox, offs, "Official");
    var payIn = document.createElement("select"); opt(payIn, "vol", "Volunteers. No cost."); opt(payIn, "paid", "Paid"); s4.appendChild(fr("Are the officials volunteers or paid?", payIn, "f-pay"));
    var payTxt = document.createElement("input"); payTxt.type = "text"; payTxt.maxLength = 200; var payBox = fr("The amount, and which board pays how much (IHCC pays nothing)", payTxt, "f-paytxt"); payBox.hidden = true; s4.appendChild(payBox);
    payIn.addEventListener("change", function () { payBox.hidden = payIn.value !== "paid"; });
    s4.appendChild(el("h3", "Commentators"));
    var comBox = el("div"), coms = []; s4.appendChild(comBox);
    var addCom = el("button", "Add a commentator"); addCom.type = "button"; addCom.addEventListener("click", function () { personRow(comBox, coms, "Commentator"); }); s4.appendChild(addCom);
    s4.appendChild(el("p", "If you add no commentator, the form says \"None\".", "field-hint"));
    var bcIn = document.createElement("select"); opt(bcIn, "", "Choose"); opt(bcIn, "yes", "Yes"); opt(bcIn, "no", "No"); s4.appendChild(fr("Live broadcast", bcIn, "f-bc"));
    var chIn = document.createElement("input"); chIn.type = "text"; chIn.maxLength = 150; var chBox = fr("Channel of the live broadcast", chIn, "f-ch"); chBox.hidden = true; s4.appendChild(chBox);
    bcIn.addEventListener("change", function () { chBox.hidden = bcIn.value !== "yes"; });
    rest.appendChild(s4);

    // Part 6
    var s5 = el("section"); s5.setAttribute("aria-labelledby", "h-p6"); var h5 = el("h2", "Step 7: Budget and prizes"); h5.id = "h-p6"; s5.appendChild(h5);
    var budIn = document.createElement("input"); budIn.type = "text"; budIn.maxLength = 300; budIn.value = "No cost"; s5.appendChild(fr("Budget (write the total and each cost and who pays, or \"No cost\")", budIn, "f-bud"));
    var przIn = document.createElement("textarea"); przIn.maxLength = 400; przIn.value = "One certificate for the winner of each series, given by the boards together. No cash prize."; s5.appendChild(fr("Prizes (no cash prize)", przIn, "f-prz"));
    var go = el("button", "Create the form"); go.type = "button"; go.className = "go"; s5.appendChild(go);
    rest.appendChild(s5);

    go.addEventListener("click", function () {
      var errs = [], pb = propBoard.value;
      if (!nameIn.value.trim()) errs.push("the series name");
      if (!subIn.value) errs.push("the date of submission");
      var pp = propPick.get(); if (!pp || pp.none) errs.push("who proposed the series"); if (!propDate.value) errs.push("the date it was proposed");
      accs.forEach(function (a) { var p = a.p.get(); if (!p || p.none) errs.push("who accepted for " + bname(a.code)); if (!a.d.value) errs.push("the date " + bname(a.code) + " accepted"); });
      codes.forEach(function (c) { var p = senders[c].get(); if (!p || p.none) errs.push("who sends the form from " + bname(c)); });
      var played = FORMATS.filter(function (f) { return parseInt(counts[f[0]].value, 10) > 0; });
      if (!played.length) errs.push("at least one format with matches");
      var sched = {};
      played.forEach(function (f) {
        sched[f[0]] = [];
        schedBox[f[0]].querySelectorAll(".row").forEach(function (r, n) {
          var i = r.querySelectorAll("input"); if (!i[0].value || !i[1].value) errs.push(f[1] + " match " + (n + 1) + ": date and time"); else sched[f[0]].push(fmtDate(i[0].value) + ", " + fmtTime(i[1].value));
        });
      });
      var capOf = {};
      codes.forEach(function (c) { capOf[c] = {}; played.forEach(function (f) { var p = caps[c][f[0]].get(); if (!p || p.none) errs.push("the " + f[1] + " captain of " + bname(c)); else capOf[c][f[0]] = p; }); });
      var offTxt = [];
      if (offs.length < 2) errs.push("at least two officials");
      offs.forEach(function (o, n) {
        var p = o.pk.get(); if (!o.sel.value || !p || p.none) { errs.push("official " + (n + 1)); return; }
        if (codes.indexOf(o.sel.value) > -1) { errs.push("official " + (n + 1) + " belongs to a board that plays in this series. Choose an official from another board"); return; }
        var bt = o.sel.value === "outside" ? o.org.value.trim() : bname(o.sel.value);
        offTxt.push("Display name: " + p.display_name + ".. Real name: " + p.real_name + ".." + (bt ? " (" + bt + ")." : ""));
      });
      var comTxt = [];
      coms.forEach(function (o, n) {
        var p = o.pk.get(); if (!o.sel.value || !p || p.none) { errs.push("commentator " + (n + 1)); return; }
        var bt = o.sel.value === "outside" ? o.org.value.trim() : bname(o.sel.value);
        comTxt.push("Display name: " + p.display_name + ".. Real name: " + p.real_name + ".." + (bt ? " (" + bt + ")." : ""));
      });
      if (payIn.value === "paid" && !payTxt.value.trim()) errs.push("the payment of the officials");
      if (!bcIn.value) errs.push("the live broadcast"); else if (bcIn.value === "yes" && !chIn.value.trim()) errs.push("the channel of the live broadcast");
      if (!budIn.value.trim()) errs.push("the budget"); if (!przIn.value.trim()) errs.push("the prizes");
      if (errs.length) { say("Please fill in: " + errs.join("; ") + ".", true); return; }
      say("");

      var multi = codes.length > 2;
      var boardsTxt = listText(codes.map(function (c) { return bname(c) + " (" + c + ")"; }));
      var propTxt = bname(pb) + ", by its " + (pp.role === "deputy" ? "Deputy Director" : "Director") + ": " + pf(pp) + " Proposed on " + fmtDate(propDate.value) + ".";
      var accLines = accs.map(function (a) { var p = a.p.get(); return bname(a.code) + ", by its " + (p.role === "deputy" ? "Deputy Director" : "Director") + ": " + pf(p) + " Accepted on " + fmtDate(a.d.value) + "."; });
      var hasT = counts.T20.value !== "0", hasO = counts.ODI.value !== "0", hasTest = counts.Test.value !== "0";
      var lvl = [];
      var shoot = hasT && hasO ? "A level T20 or ODI match" : hasT ? "A level T20 match" : hasO ? "A level ODI match" : "";
      var rules = "Each format is a separate series with its own winner. In each series the board with more match wins wins that series. If level, that series is drawn." + (hasTest ? " A level Test match is a tie." : "") + (shoot ? " " + shoot + " goes to the super over until there is a result." : "");
      function schedBlock(f) { var n = parseInt(counts[f[0]].value, 10); if (!n) return f[1] + " series: Not played."; return f[1] + " series:\n" + sched[f[0]].map(function (s, i) { return "Match " + (i + 1) + ": " + s + "."; }).join("\n"); }
      var capLines = codes.map(function (c) {
        var names = played.map(function (f) { return capOf[c][f[0]]; }), same = names.every(function (p) { return pf(p) === pf(names[0]); });
        if (same) return bname(c) + ", for " + listText(played.map(function (f) { return f[1]; })) + ": " + pf(names[0]);
        return bname(c) + ":\n" + played.map(function (f) { return f[1] + " series: " + pf(capOf[c][f[0]]); }).join("\n");
      });
      var payLine = payIn.value === "paid" ? "The officials are paid. " + payTxt.value.trim() : (offTxt.length === 2 ? "Both officials" : "All officials") + " are volunteers. No cost.";
      var out = $("outBox"); out.textContent = "";
      codes.forEach(function (c) {
        var sp = senders[c].get(), sendRole = sp.role === "deputy" ? "Deputy Director" : "Director";
        var lines = [
          "International Hand Cricket Council (IHCC)", "Series Proposal Form", "",
          "To: The General Secretary, International Hand Cricket Council (IHCC)", "Subject: Request for approval of a series",
          "Date of submission: " + fmtDate(subIn.value), "Series name: " + nameIn.value.trim(), "",
          "Part 1: Boards", "1.1 Type: " + (multi ? "multi-board series." : "bilateral series."), "1.2 Boards taking part: " + boardsTxt + ".",
          "1.3 Proposed by: " + propTxt, "1.4 Accepted by: " + accLines.join(" "),
          "1.5 Sent by: the " + sendRole + " of " + bname(c) + ": " + pf(sp), "",
          "Part 2: Series and matches",
          "2.1 " + FORMATS.map(function (f) { var n = parseInt(counts[f[0]].value, 10); return f[1] + " series: " + (n ? n + (n === 1 ? " match" : " matches") : "Not played") + "."; }).join(" "),
          "2.2 " + rules, "",
          "Part 3: Schedule (times in PKT)",
          "3.1 " + schedBlock(FORMATS[0]), "3.2 " + schedBlock(FORMATS[1]), "3.3 " + schedBlock(FORMATS[2]),
          "3.4 Rest days: " + (restIn.value.trim() || "None") + ".", "3.5 Reserve date: " + (resIn.value ? fmtDate(resIn.value) : "None") + ".", "3.6 Clash with IHCC events: " + (clashIn.value.trim() || "none") + ".", "",
          "Part 4: Teams",
          "4.1 Squad: the whole squad of each board, as recorded in IHCC, for all formats. The captain of each board sends the playing ten before every match.",
          "4.2 Captains:", capLines.join("\n"), "",
          "Part 5: Officials and broadcast",
          "5.1 Officials (each match, the officials take their places between themselves):", offTxt.join("\n"),
          "5.2 " + payLine, "5.3 Commentators: " + (comTxt.length ? "\n" + comTxt.join("\n") : "None."),
          "5.4 Live broadcast: " + (bcIn.value === "yes" ? "Yes. Channel: " + chIn.value.trim() + "." : "No."), "",
          "Part 6: Sponsor, budget and prizes", "6.1 Sponsor: No sponsor.", "6.2 Budget: " + budIn.value.trim() + (/[.]$/.test(budIn.value.trim()) ? "" : "."), "6.3 Prizes: " + przIn.value.trim(), "",
          "Part 7: Declaration",
          "We, the boards named in this form, accept the IHCC Constitution, the Rule Book and the Playing Regulations, as they stand, and everything in this form is true and decided among us.",
          "Sent by: " + pf(sp) + (sp.role && ROLE_TXT[sp.role] ? "" : " " + sendRole + "..") + " " + fmtDate(subIn.value) + "."
        ];
        var wrap = el("div", null, "out"), ta = document.createElement("textarea"), tid = nid("ta"); ta.id = tid; ta.readOnly = true; ta.value = lines.join("\n");
        wrap.appendChild(fr("Form from " + bname(c), ta, tid));
        var cp = el("button", "Copy the form of " + bname(c)); cp.type = "button"; cp.className = "go";
        cp.addEventListener("click", async function () {
          try { await navigator.clipboard.writeText(ta.value); } catch (e) { ta.focus(); ta.select(); try { document.execCommand("copy"); } catch (e2) {} }
          say("Copied: the form of " + bname(c) + ".", false);
        });
        wrap.appendChild(cp); out.appendChild(wrap);
      });
      $("outSec").hidden = false; $("h-out").focus();
    });
  }
})();
