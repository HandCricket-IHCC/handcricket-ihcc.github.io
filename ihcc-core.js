/* IHCC shared core: the small helpers and the one site setting that many page scripts used to copy.
   Loaded before every page script. Page scripts read these as window.IHCC.<name>.
   To change the Supabase project, change URL and KEY here only. */
(function () {
  "use strict";
  var URL = "https://krkrpcnovdobnscknfnw.supabase.co";
  var KEY = "sb_publishable_ZUJcEJgLgksBWY5Y3NUdKQ_xNIvs6t4";
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  /* fetch with a time limit: if the server does not answer in 30 seconds the call fails with "timeout",
     which the pages treat as "no internet" (plain sentence plus a Try again button). */
  var NET_LIMIT_MS = 30000;
  function timedFetch(url, opts) {
    opts = opts || {};
    if (typeof AbortController === "undefined") return fetch(url, opts);
    var ctl = new AbortController(), timedOut = false;
    var t = setTimeout(function () { timedOut = true; ctl.abort(); }, NET_LIMIT_MS);
    if (opts.signal) { try { opts.signal.addEventListener("abort", function () { ctl.abort(); }); } catch (e) {} }
    var o = {}; for (var k in opts) o[k] = opts[k]; o.signal = ctl.signal;
    return fetch(url, o).then(function (r) { clearTimeout(t); return r; }, function (e) {
      clearTimeout(t);
      throw timedOut ? new Error("timeout") : e;
    });
  }

  /* The 13 Member Boards (same as the boards and board_names tables). name = the database name,
     code = short code, display = official name shown to people, join = short label, active = false for a board that is not playing now.
     NEW BOARD: add one line here, in the database (boards, board_names) and nowhere else. */
  var BOARDS = [
    { name: "Afghanistan Hand Cricket Board", code: "AHCB", display: "Afghanistan Hand Cricket Board", join: "Afghanistan", active: true },
    { name: "Australia Hand Cricket Board", code: "HCA", display: "Hand Cricket Australia", join: "Australia", active: true },
    { name: "Bangladesh Hand Cricket Board", code: "BHCB", display: "Bangladesh Hand Cricket Board", join: "Bangladesh", active: true },
    { name: "England Hand Cricket Board", code: "EWHCB", display: "England and Wales Hand Cricket Board", join: "England and Wales", active: true },
    { name: "Germany Hand Cricket Board", code: "GHCF", display: "German Hand Cricket Federation", join: "Germany", active: false },
    { name: "India Hand Cricket Board", code: "BCHCI", display: "Board of Control for Hand Cricket in India", join: "India", active: true },
    { name: "Nepal Hand Cricket Board", code: "HCAN", display: "Hand Cricket Association of Nepal", join: "Nepal", active: true },
    { name: "New Zealand Hand Cricket Board", code: "NZHC", display: "New Zealand Hand Cricket", join: "New Zealand", active: true },
    { name: "Pakistan Hand Cricket Board", code: "PHCB", display: "Pakistan Hand Cricket Board", join: "Pakistan", active: true },
    { name: "South Africa Hand Cricket Board", code: "HCSA", display: "Hand Cricket South Africa", join: "South Africa", active: true },
    { name: "Sri Lanka Hand Cricket Board", code: "SLHC", display: "Sri Lanka Hand Cricket", join: "Sri Lanka", active: true },
    { name: "UAE Hand Cricket Board", code: "EHCB", display: "Emirates Hand Cricket Board", join: "UAE", active: true },
    { name: "USA Hand Cricket Board", code: "USAHC", display: "USA Hand Cricket", join: "USA", active: true }
  ];
  function byName(n) { for (var i = 0; i < BOARDS.length; i++) if (BOARDS[i].name === n) return BOARDS[i]; return null; }
  function byCode(c) { for (var i = 0; i < BOARDS.length; i++) if (BOARDS[i].code === c) return BOARDS[i]; return null; }
  /* active boards sorted by official name, then the inactive ones (the order the series pages always used) */
  function sortedBoards() {
    var a = BOARDS.filter(function (b) { return b.active; }).sort(function (x, y) { return x.display < y.display ? -1 : x.display > y.display ? 1 : 0; });
    return a.concat(BOARDS.filter(function (b) { return !b.active; }));
  }

  /* Spoken lines (13 Dec 2026). Every fact is its own short sentence that ends in a full stop, so a screen reader pauses between facts:
     "New Zealand. Group A. 54 points. Played 6, won 5."  Never "..": (share-text excepted) Braille shows the dots and some voices say "dot dot".
     PAUSE is the one place that decides how a pause is written. */
  var PAUSE = ". ";
  function sentence(parts) {
    var out = [];
    (parts || []).forEach(function (p) {
      if (p == null) return;
      var t = String(p).replace(/\s+/g, " ").trim().replace(/[.,;:\s]+$/, "");
      if (t) out.push(t);
    });
    return out.length ? out.join(PAUSE) + "." : "";
  }
  /* One row of a list for a screen reader and for the eye (see rows.css).
     o.say     the one spoken sentence for the whole row (use sentence([...]))
     o.cells   what the eye sees: array of [class, text or element]; hidden from screen readers
     o.href    optional: the whole row is one link (one swipe, one Tab stop)
     o.actions optional: buttons or links after the sentence (each is its own stop)
     o.cls     optional extra class for the row */
  function rowItem(o) {
    var E = function (tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
    var li = E("li", null, "rrow" + (o.cls ? " " + o.cls : ""));
    var main = E(o.href ? "a" : "div", null, "rmain"); if (o.href) main.href = o.href;
    main.appendChild(E("span", o.say, "rsay"));
    var cells = E("div", null, "rcells"); cells.setAttribute("aria-hidden", "true");
    (o.cells || []).forEach(function (c) {
      var s = E("span", null, "c " + c[0]);
      if (c[1] && c[1].nodeType) s.appendChild(c[1]); else s.textContent = c[1] == null ? "" : String(c[1]);
      cells.appendChild(s);
    });
    main.appendChild(cells); li.appendChild(main);
    if (o.actions && o.actions.length) { var a = E("div", null, "racts"); o.actions.forEach(function (n) { a.appendChild(n); }); li.appendChild(a); }
    return li;
  }

  window.IHCC = {
    URL: URL,
    sentence: sentence,
    rowItem: rowItem,
    KEY: KEY,
    MONTHS: MONTHS,
    timedFetch: timedFetch,
    BOARDS: BOARDS,
    /* official name for a database board name ("Australia Hand Cricket Board" gives "Hand Cricket Australia") */
    boardDisplay: function (name) { var b = byName(name); return b ? b.display : name; },
    /* official name for a short code ("HCA" gives "Hand Cricket Australia") */
    codeDisplay: function (code) { var b = byCode(code); return b ? b.display : code; },
    /* database board name for a short code */
    codeName: function (code) { var b = byCode(code); return b ? b.name : code; },
    /* active boards as [code, official name], sorted by official name (series forms) */
    codePairs: function () { return sortedBoards().filter(function (b) { return b.active; }).map(function (b) { return [b.code, b.display]; }); },
    /* object code to official name for all boards, active first */
    codeMap: function () { var o = {}; sortedBoards().forEach(function (b) { o[b.code] = b.display; }); return o; },
    /* all database board names */
    boardNames: function () { return BOARDS.map(function (b) { return b.name; }); },
    /* address of a public RPC called with fetch, for example rpcUrl("public_core") */
    rpcUrl: function (name) { return URL + "/rest/v1/rpc/" + name; },
    /* make an element: el("p", "text", "class") */
    el: function (tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; },
    /* "5 Dec 2026, 21:15" style date and time for a timestamp */
    when: function (d) { var x = new Date(d); return isNaN(x) ? "" : x.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }); },
    /* "2026-12-05" becomes "5 December 2026" */
    fmtDate: function (v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ""); return m ? (parseInt(m[3], 10) + " " + MONTHS[parseInt(m[2], 10) - 1] + " " + m[1]) : ""; },
    /* "21:15:00" becomes "9:15 PM" */
    fmtTime: function (v) { var m = /^(\d{2}):(\d{2})/.exec(v || ""); if (!m) return ""; var h = parseInt(m[1], 10), ap = h >= 12 ? "PM" : "AM"; h = h % 12; if (h === 0) h = 12; return h + ":" + m[2] + " " + ap; },
    /* player line used in series messages */
    pf: function (p) { return "Display name: " + p.display_name + ". Real name: " + p.real_name + "."; },
    pfShare: function (p) { return "Display name: " + p.display_name + ".. Real name: " + p.real_name + ".."; }, /* share-text */
    /* yes or no question (uses the page dialog when it is loaded) */
    ask: function (q, yes, no) { return window.IHCCDialog ? window.IHCCDialog.ask(q, yes, no) : Promise.resolve(window.confirm(q)); },
    /* readable text for an error */
    errText: function (e) { return window.IHCCErr.text(e); },
    /* throw when a result failed only because of the network, so the page can show Try again */
    netCheck: function (r) { if (r && r.error && window.IHCCLoad.isNetwork(r.error)) throw r.error; },
    /* the status line of a page (element with id "status") */
    say: function (t, err) { var s = document.getElementById("status"); s.textContent = t || ""; s.hidden = !t; s.className = "msg" + (err ? " err" : ""); if (t) s.focus(); }
  };
}());
