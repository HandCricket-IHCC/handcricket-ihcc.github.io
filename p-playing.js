(function () {
  "use strict";
  var BOARDS = [
    ["AHCB", "Afghanistan Hand Cricket Board"], ["BHCB", "Bangladesh Hand Cricket Board"], ["BCHCI", "Board of Control for Hand Cricket in India"],
    ["EHCB", "Emirates Hand Cricket Board"], ["EWHCB", "England and Wales Hand Cricket Board"], ["HCAN", "Hand Cricket Association of Nepal"],
    ["HCA", "Hand Cricket Australia"], ["HCSA", "Hand Cricket South Africa"], ["NZHC", "New Zealand Hand Cricket"],
    ["PHCB", "Pakistan Hand Cricket Board"], ["SLHC", "Sri Lanka Hand Cricket"], ["USAHC", "USA Hand Cricket"]
  ];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var btn = document.getElementById("p10Btn");
  if (!btn) return;
  if (!window.HTMLDialogElement) { btn.addEventListener("click", function () { var n = document.getElementById("p10Note"); if (n) { n.textContent = "Your browser is too old for this tool. Please update Chrome or Firefox, or open this page in a newer browser."; n.hidden = false; } }); return; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function opt(sel, v, t) { var o = el("option", "", t); o.value = v; sel.appendChild(o); }
  var uid = 0;
  function field(label, ctl) { var d = el("div", "p10f"), id = "p10c" + (++uid), l = el("label", "", label); ctl.id = id; l.setAttribute("for", id); d.appendChild(l); d.appendChild(ctl); return d; }
  function two(n) { return n < 10 ? "0" + n : String(n); }
  function dot(t) { t = String(t).trim(); return /[.]$/.test(t) ? t : t + ".."; }
  function fmtTime(v) { var m = /^(\d{2}):(\d{2})/.exec(v || ""); if (!m) return ""; var h = parseInt(m[1], 10), ap = h >= 12 ? "PM" : "AM"; h = h % 12; if (h === 0) h = 12; return h + ":" + m[2] + " " + ap; }
  function fmtDate(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ""); if (!m) return "";
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return DAYS[d.getUTCDay()] + ", " + MONTHS[+m[2] - 1] + " " + m[3] + ", " + m[1];
  }
  function pf(p) { return "Display name: " + p.display_name + ".. Real name: " + p.real_name + ".."; }

  var dlg = null, S = null, step = 0, last = null;
  var STEPS = ["captain", "vice", "players", "series", "versus", "format", "number", "date", "time", "result"];
  var OPTIONAL = { series: 1, versus: 1, format: 1, number: 1, date: 1, time: 1 };
  var TITLE = {
    series: "Series or tournament name", versus: "Who is the match against?", format: "Format", number: "Match number",
    date: "Date", time: "Time", captain: "Choose the Captain", vice: "Choose the Vice Captain", players: "Choose the other players", result: "Playing 10 is ready"
  };

  function fresh(d) { return { d: d, series: "", versus: "", format: "", number: "", date: "", time: "", captain: "", vice: "", players: [] }; }
  function squad() { return S.d.squad || []; }
  function top12() { return squad().filter(function (p) { return p.position <= 12; }); }
  function byId(id) { var a = squad(); for (var i = 0; i < a.length; i++) if (String(a[i].id != null ? a[i].id : a[i].position) === String(id)) return a[i]; return null; }
  function pid(p) { return String(p.id != null ? p.id : p.position); }

  function build() {
    var s = S, cap = byId(s.captain), vice = byId(s.vice), L = [];
    var chosen = squad().filter(function (p) { return s.players.indexOf(pid(p)) > -1; });
    if (s.series.trim()) L.push(dot(s.series));
    if (s.format) L.push(s.format + " Series..");
    if (s.date) L.push(fmtDate(s.date) + "..");
    var m = []; if (s.number.trim()) m.push("Match " + s.number.trim()); if (s.time) m.push(fmtTime(s.time));
    if (m.length) L.push(m.join(", ") + "..");
    if (s.versus) L.push(s.d.board + ".. VS " + s.versus + "..");
    L.push("Today's " + s.d.board + " Playing " + (2 + chosen.length) + "..");
    L.push("•1, Captain: " + pf(cap)); L.push("•2, Vice Captain: " + pf(vice));
    chosen.forEach(function (p, i) { L.push("•" + (i + 3) + ", " + pf(p)); });
    return L.join("\n");
  }

  function close() { if (dlg && dlg.open) dlg.close(); }
  function ensure() {
    if (dlg) return;
    dlg = el("dialog", "p10dlg"); dlg.setAttribute("aria-labelledby", "p10h");
    dlg.addEventListener("close", function () { btn.focus(); });
    document.body.appendChild(dlg);
  }
  function msg(t) { var m = dlg.querySelector(".p10msg"); if (m) { m.textContent = t || ""; m.hidden = !t; if (t) m.focus(); } }

  function render() {
    dlg.textContent = "";
    var name = STEPS[step];
    var h = el("h2", "", (name === "result" ? "" : (step < 3 ? "Step " + (step + 1) + " of 3: " : "Extra step " + (step - 2) + " of 6: ")) + TITLE[name]); h.id = "p10h"; h.tabIndex = -1; dlg.appendChild(h);
    var m = el("p", "p10msg msg err", ""); m.tabIndex = -1; m.hidden = true; m.setAttribute("role", "alert"); dlg.appendChild(m);
    var body = el("div"), get = null; dlg.appendChild(body);
    if (name === "series") { var i1 = el("input"); i1.type = "text"; i1.maxLength = 100; i1.value = S.series; i1.autocomplete = "off"; body.appendChild(field("Series or tournament name, for example T20 World Cup.. Season 1", i1)); get = function () { S.series = i1.value; return true; }; }
    if (name === "versus") {
      var s2 = el("select"); opt(s2, "", "Not written");
      BOARDS.forEach(function (b) { if (b[0] !== S.d.code) opt(s2, b[1], b[1]); }); s2.value = S.versus; body.appendChild(field("Playing against", s2)); get = function () { S.versus = s2.value; return true; };
    }
    if (name === "format") {
      var s3 = el("select"); opt(s3, "", "Not written"); ["T20", "ODI", "Test"].forEach(function (f) { opt(s3, f, f); }); s3.value = S.format; body.appendChild(field("Format", s3)); get = function () { S.format = s3.value; return true; };
    }
    if (name === "number") { var i4 = el("input"); i4.type = "text"; i4.maxLength = 10; i4.value = S.number; i4.autocomplete = "off"; body.appendChild(field("Match number, for example 5", i4)); get = function () { S.number = i4.value; return true; }; }
    if (name === "date") { var i5 = el("input"); i5.type = "date"; i5.value = S.date; body.appendChild(field("Date of the match", i5)); get = function () { S.date = i5.value; return true; }; }
    if (name === "time") { var i6 = el("input"); i6.type = "time"; i6.value = S.time; body.appendChild(field("Time of the match", i6)); get = function () { S.time = i6.value; return true; }; }
    if (name === "captain") {
      var s7 = el("select"); opt(s7, "", "Choose"); top12().forEach(function (p) { opt(s7, pid(p), p.position + ". " + p.display_name + " (" + p.real_name + ")"); }); s7.value = S.captain;
      body.appendChild(field("Captain (from the first twelve)", s7));
      get = function () { if (!s7.value) { msg("Please choose the Captain."); s7.focus(); return false; } if (S.captain !== s7.value) { S.players = S.players.filter(function (x) { return x !== s7.value; }); if (S.vice === s7.value) S.vice = ""; } S.captain = s7.value; return true; };
    }
    if (name === "vice") {
      var s8 = el("select"); opt(s8, "", "Choose"); top12().forEach(function (p) { if (pid(p) !== S.captain) opt(s8, pid(p), p.position + ". " + p.display_name + " (" + p.real_name + ")"); }); s8.value = S.vice;
      body.appendChild(field("Vice Captain (from the first twelve)", s8));
      get = function () { if (!s8.value) { msg("Please choose the Vice Captain."); s8.focus(); return false; } if (S.vice !== s8.value) S.players = S.players.filter(function (x) { return x !== s8.value; }); S.vice = s8.value; return true; };
    }
    if (name === "players") {
      var fs = el("fieldset"), lg = el("legend", "", "Choose up to 8 players. You may choose fewer."); fs.appendChild(lg); var boxes = [];
      squad().forEach(function (p) {
        if (pid(p) === S.captain || pid(p) === S.vice) return;
        var row = el("div", "p10r"), cb = el("input"), id = "p10p" + pid(p), l = el("label", "", p.position + ". " + p.display_name + " (" + p.real_name + ")");
        cb.type = "checkbox"; cb.id = id; cb.setAttribute("aria-label", l.textContent); l.setAttribute("aria-hidden", "true"); cb.value = pid(p); cb.checked = S.players.indexOf(pid(p)) > -1; l.setAttribute("for", id); row.appendChild(cb); row.appendChild(l); fs.appendChild(row); boxes.push(cb);
      });
      if (!boxes.length) fs.appendChild(el("p", "", "There are no other players in the squad."));
      var cnt = el("p", "p10cnt", ""); cnt.setAttribute("role", "status");
      function upd() { var n = boxes.filter(function (b) { return b.checked; }).length; cnt.textContent = n + " of 8 chosen."; }
      boxes.forEach(function (b) { b.addEventListener("change", function () { var n = boxes.filter(function (x) { return x.checked; }).length; if (n > 8) { b.checked = false; msg("You can choose at most 8 players."); } else msg(""); upd(); }); });
      body.appendChild(fs); body.appendChild(cnt); upd();
      get = function () { S.players = boxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value; }); return true; };
    }
    var bar = el("div", "p10bar");
    function b(text, fn, alt) { var x = el("button", alt ? "alt" : "", text); x.type = "button"; x.addEventListener("click", fn); bar.appendChild(x); return x; }
    if (name === "result") {
      var ta = el("textarea"); ta.readOnly = true; ta.value = build(); ta.rows = 14; body.appendChild(field("Playing 10 text", ta));
      b("Copy the Playing 10", async function () {
        try { await navigator.clipboard.writeText(ta.value); } catch (e) { ta.focus(); ta.select(); try { document.execCommand("copy"); } catch (e2) {} }
        var m2 = dlg.querySelector(".p10msg"); m2.className = "p10msg msg"; m2.setAttribute("role", "status"); m2.textContent = "Copied. You can paste it now."; m2.hidden = false; m2.focus();
      });
      b("Change the choices", function () { step = 0; render(); h2focus(); }, true);
      b("Start again", function () { S = fresh(S.d); last = S; step = 0; render(); h2focus(); }, true);
      b("Close", close, true);
    } else {
      if (step > 0) b("Back", function () { if (get) get(); step -= 1; render(); h2focus(); }, true);
      if (OPTIONAL[name]) b("Skip", function () { if (name === "series") S.series = ""; if (name === "versus") S.versus = ""; if (name === "format") S.format = ""; if (name === "number") S.number = ""; if (name === "date") S.date = ""; if (name === "time") S.time = ""; step += 1; render(); h2focus(); }, true);
      if (name === "players") b("Done", function () { if (get && !get()) return; step = STEPS.indexOf("result"); render(); h2focus(); });
      b("Next", function () { if (get && !get()) return; step += 1; render(); h2focus(); });
      b("Cancel", close, true);
    }
    dlg.appendChild(bar);
  }
  function h2focus() { var h = dlg.querySelector("#p10h"); if (h) h.focus(); }

  btn.addEventListener("click", function () {
    var d = window.__boardData;
    var note = document.getElementById("p10Note");
    if (!d || !d.squad || d.squad.length < 2) { note.textContent = "This board needs at least two players in its squad first."; note.hidden = false; return; }
    note.hidden = true;
    ensure(); if (last && last.d && last.d.code === d.code) { S = last; S.d = d; } else { S = fresh(d); last = S; } step = 0; render(); dlg.showModal(); h2focus();
  });
})();
