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
  /* Short web name of each board (14 Dec 2026), used in the WhatsApp share address (/b/pakistan) and the board
     calendar (calendar/pakistan.ics). tools/daily.py reads this list too, so a new board needs one line here. */
  var SLUG = { AHCB: "afghanistan", HCA: "australia", BHCB: "bangladesh", EWHCB: "england", GHCF: "germany", BCHCI: "india", HCAN: "nepal",
    NZHC: "new-zealand", PHCB: "pakistan", HCSA: "south-africa", SLHC: "sri-lanka", EHCB: "uae", USAHC: "usa" };
  function byName(n) { for (var i = 0; i < BOARDS.length; i++) if (BOARDS[i].name === n) return BOARDS[i]; return null; }
  function byCode(c) { for (var i = 0; i < BOARDS.length; i++) if (BOARDS[i].code === c) return BOARDS[i]; return null; }
  /* active boards sorted by official name, then the inactive ones (the order the series pages always used) */
  function sortedBoards() {
    var a = BOARDS.filter(function (b) { return b.active; }).sort(function (x, y) { return x.display < y.display ? -1 : x.display > y.display ? 1 : 0; });
    return a.concat(BOARDS.filter(function (b) { return !b.active; }));
  }


  /* Desk messages (14 Dec 2026). An error, or a message after a form, still takes focus. After a button on a queue card
     (Approve, Reject and the like) the result is only announced by the polite status line, and focus moves to the heading of the
     card that takes the place of the one just handled, or to the status line when the queue is empty. The page does not jump to the top. */
  var lastCard = null;
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("button") : null;
    var card = b && b.closest ? b.closest("section.card") : null;
    if (card && card.parentNode) lastCard = { parent: card.parentNode, idx: Array.prototype.indexOf.call(card.parentNode.children, card), at: Date.now() };
    else if (b && !(b.closest && b.closest("dialog"))) lastCard = null; /* a button of a dialog keeps the card that opened it */
  }, true);
  function cardHeading(c) { var id = c.getAttribute("aria-labelledby"); return (id && document.getElementById(id)) || c.querySelector("h2,h3,h4"); }
  function say(t, err) {
    var s = document.getElementById("status"); if (!s) return;
    var wasHidden = s.hidden, cur = lastCard; lastCard = null; if (cur && Date.now() - cur.at > 120000) cur = null;
    s.className = "msg" + (err ? " err" : ""); s.hidden = !t;
    if (!t) { s.textContent = ""; return; }
    if (err || !cur || !cur.parent.isConnected) { s.textContent = t; s.focus(); return; }
    if (wasHidden) { s.textContent = ""; setTimeout(function () { s.textContent = t; }, 120); } else s.textContent = t;
    var done = false, mo = null;
    function land() {
      if (done) return; done = true; if (mo) mo.disconnect();
      var cards = cur.parent.querySelectorAll(":scope > section.card");
      var h = cards.length ? cardHeading(cards[Math.min(cur.idx, cards.length - 1)]) : null;
      if (h) { h.setAttribute("tabindex", "-1"); h.focus(); } else { s.setAttribute("tabindex", "-1"); s.focus(); }
    }
    if (window.MutationObserver) { mo = new MutationObserver(land); mo.observe(cur.parent, { childList: true }); }
    setTimeout(function () { if (!done) { done = true; if (mo) mo.disconnect(); } }, 8000);
  }


  /* Form errors tied to their fields (14 Dec 2026): a sentence after the field, aria-invalid and aria-describedby on the field. */
  var form = {
    clear: function (ids) {
      ids.forEach(function (id) {
        var f = document.getElementById(id), m = document.getElementById("e-" + id); if (m) m.remove(); if (!f) return;
        f.removeAttribute("aria-invalid");
        var d = (f.getAttribute("aria-describedby") || "").split(/\s+/).filter(function (x) { return x && x !== "e-" + id; }).join(" ");
        if (d) f.setAttribute("aria-describedby", d); else f.removeAttribute("aria-describedby");
      });
    },
    error: function (id, text) {
      var f = document.getElementById(id); if (!f) return;
      var m = document.createElement("p"); m.className = "ferr"; m.id = "e-" + id; m.textContent = text;
      var anchor = f.type === "checkbox" && f.parentNode ? f.parentNode : f; anchor.insertAdjacentElement("afterend", m);
      f.setAttribute("aria-invalid", "true");
      f.setAttribute("aria-describedby", ((f.getAttribute("aria-describedby") || "") + " e-" + id).trim());
    },
    /* rules: [{ id, ok, text }]; shows the sentence after each field that is not ok, puts focus on the first one, returns the summary sentence or "" when all is well */
    run: function (rules) {
      form.clear(rules.map(function (r) { return r.id; }));
      var bad = rules.filter(function (r) { return !r.ok; });
      bad.forEach(function (r) { form.error(r.id, r.text); });
      if (!bad.length) return "";
      var f = document.getElementById(bad[0].id); if (f) f.focus();
      return bad.length === 1 ? "One thing needs fixing. " + bad[0].text : bad.length + " things need fixing. The first is: " + bad[0].text;
    }
  };

  /* One Supabase client for the whole page (14 Dec 2026). Every page script calls IHCC.sb() instead of making its own client,
     so a page never has two clients fighting over the same sign-in. Google sign-in uses the PKCE flow (the browser keeps a
     secret and swaps the one-time code for the session itself). The browser's own lock keeps two tabs from refreshing the
     session at the same moment (the old hand-made "no lock" setting is gone). Returns null when supabase-js is not loaded. */
  var sbClient = null;
  function sb() {
    if (sbClient) return sbClient;
    if (!window.supabase || !window.supabase.createClient) return null;
    sbClient = window.supabase.createClient(URL, KEY, { global: { fetch: timedFetch }, auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" } });
    if (!window.__ihccSb) window.__ihccSb = sbClient;
    return sbClient;
  }

  /* Share (14 Dec 2026). The phone's own share sheet (WhatsApp, Messenger and so on) opens with only the link and one
     public line. Where a browser has no share sheet, the link is copied and the status line says "Link copied."
     Nothing is ever sent by itself: the person picks the app and presses send there. */
  function copyText(text) {
    function old() {
      var ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("aria-hidden", "true"); ta.setAttribute("readonly", "");
      ta.className = "offscreen"; document.body.appendChild(ta); ta.select(); var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {} ta.remove(); return ok;
    }
    try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(function () { return true; }, old); } catch (e) {}
    return Promise.resolve(old());
  }
  /* shareButton("Share this board", { title, text, url }) gives a <p> with the button and its status line */
  function shareButton(label, info) {
    var p = document.createElement("p"); p.className = "sharebar";
    var b = document.createElement("button"); b.type = "button"; b.className = "sharebtn"; b.textContent = label;
    var st = document.createElement("span"); st.className = "sharemsg"; st.setAttribute("role", "status"); st.setAttribute("aria-live", "polite");
    b.addEventListener("click", function () {
      var d = typeof info === "function" ? info() : info; if (!d || !d.url) return;
      st.textContent = "";
      var data = { title: d.title || "", text: d.text || "", url: d.url };
      if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
        navigator.share(data).then(function () {}, function (e) {
          if (e && e.name === "AbortError") return; /* the person closed the share sheet */
          copyText(d.url).then(function (ok) { st.textContent = ok ? "Link copied." : "Sharing did not work on this phone. The link is " + d.url; });
        });
        return;
      }
      copyText(d.url).then(function (ok) { st.textContent = ok ? "Link copied." : "Copying did not work on this phone. The link is " + d.url; });
    });
    p.appendChild(b); p.appendChild(document.createTextNode(" ")); p.appendChild(st);
    return p;
  }

  /* Plain sentences for the detail of a history line (14 Dec 2026): { old_name: "A", new_name: "B" } becomes
     "Old name: A. New name: B." Lists are joined with commas, inner groups become "Number 1: before A, after B." */
  function label(k) { k = String(k).replace(/_/g, " "); return /^\d+$/.test(k) ? "Number " + k : k.charAt(0).toUpperCase() + k.slice(1); }
  function plainValue(v) {
    if (v == null || v === "") return "none";
    if (Array.isArray(v)) return v.length ? v.map(plainValue).join(", ") : "none";
    if (typeof v === "object") {
      if ("old" in v || "new" in v) return "before " + plainValue(v.old) + ", after " + plainValue(v["new"]);
      return Object.keys(v).map(function (k) { return label(k).toLowerCase() + " " + plainValue(v[k]); }).join(", ");
    }
    if (v === true) return "yes"; if (v === false) return "no";
    return String(v).replace(/\s+$/, "").replace(/\.$/, "");
  }
  function plainDetail(d) {
    if (d == null) return "";
    if (typeof d !== "object") return plainValue(d) + ".";
    var ks = Object.keys(d); if (!ks.length) return "";
    return ks.map(function (k) { return label(k) + ": " + plainValue(d[k]) + "."; }).join(" ");
  }

  /* Icons (14 Dec 2026, round 3; Lucide, drawn by tokens.css, see tools/icons.py). icon("search") gives
     <span class="ic" data-ic="search" aria-hidden="true">: decoration next to written words, never read aloud. */
  function icon(name) { var s = document.createElement("span"); s.className = "ic"; s.setAttribute("data-ic", name); s.setAttribute("aria-hidden", "true"); return s; }
  /* put an icon in front of the words of an element, once */
  function withIcon(node, name) {
    if (node && !(node.firstChild && node.firstChild.nodeType === 1 && node.firstChild.classList && node.firstChild.classList.contains("ic"))) node.insertBefore(icon(name), node.firstChild);
    return node;
  }
  /* On the work desks (a page with #panel), buttons whose words start with "Approve" get a tick and those that start with
     "Reject" get a cross, wherever a page script makes them. The words stay first for the eye and are all that is read. */
  (function () {
    function mark(root) {
      if (!root || !root.querySelectorAll) return;
      var bs = root.querySelectorAll("button");
      for (var i = 0; i < bs.length; i++) {
        var t = (bs[i].textContent || "").replace(/^\s+/, "");
        if (/^Approve\b/.test(t)) withIcon(bs[i], "check"); else if (/^Reject\b/.test(t)) withIcon(bs[i], "x");
      }
    }
    function start() {
      var panel = document.getElementById("panel"); if (!panel || typeof MutationObserver === "undefined") return;
      mark(panel);
      new MutationObserver(function (list) { for (var i = 0; i < list.length; i++) for (var j = 0; j < list[i].addedNodes.length; j++) { var n = list[i].addedNodes[j]; if (n.nodeType === 1) { if (n.tagName === "BUTTON") mark(n.parentNode); else mark(n); } } })
        .observe(panel, { childList: true, subtree: true });
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  }());

  /* World Test Championship helpers (14 Dec 2026, round 4), used by the WTC pages, the board page and the home page.
     wtcShort("PHCB") gives "Pakistan" (the short names of the WTC pages). pktLong(time) gives "10 December 2026,
     9:40 PM PKT". wtcLastUpdated(data of public_wtc) gives the "Last updated" line: the time the newest result was
     entered and which match it was, or "No result has been entered yet." */
  var WSHORT = { AHCB: "Afghanistan", HCA: "Australia", BHCB: "Bangladesh", EWHCB: "England", BCHCI: "India", HCAN: "Nepal", NZHC: "New Zealand", PHCB: "Pakistan", HCSA: "South Africa", SLHC: "Sri Lanka", EHCB: "UAE", USAHC: "USA", GHCF: "Germany" };
  function wtcShort(code) { return WSHORT[String(code || "").toUpperCase()] || String(code || ""); }
  function pktParts(t) {
    var x = new Date(t); if (isNaN(x)) return null;
    var d = new Date(x.getTime() + 5 * 3600000); /* Pakistan time is UTC+5 all year */
    var h = d.getUTCHours(), m = d.getUTCMinutes(), ap = h >= 12 ? "PM" : "AM"; h = h % 12; if (h === 0) h = 12;
    return { day: d.getUTCDate(), month: MONTHS[d.getUTCMonth()], year: d.getUTCFullYear(), wd: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getUTCDay()], time: h + ":" + (m < 10 ? "0" : "") + m + " " + ap };
  }
  function pktLong(t) { var p = pktParts(t); return p ? p.day + " " + p.month + " " + p.year + ", " + p.time + " PKT" : ""; }
  function wtcLastUpdated(j) {
    var done = ((j && j.matches) || []).filter(function (m) { return !!m.result; });
    if (!done.length) return "No result has been entered yet.";
    done.sort(function (a, b) { return new Date(b.entered_at || b.ts) - new Date(a.entered_at || a.ts); });
    var m = done[0], what = wtcShort(m.a_code) + " v " + wtcShort(m.b_code);
    return m.entered_at ? "Last updated on " + pktLong(m.entered_at) + ", after the result of " + what + "." : "Last updated after the result of " + what + ".";
  }

  /* One board in the World Test Championship (14 Dec 2026, round 4), for the board page card and the home "My board"
     card. wtcBoard(data of public_wtc, "PHCB") gives sentences, each null when there is nothing to say:
     rank: "Rank 1 of 12, 12 points." (or "No Test has been played yet, 0 points.");
     live: "On now: v India, Test 2 of 3.";
     next: "Next Test: v India, Friday 1 January 2027, 8:15 PM PKT." (or "Next Test: none scheduled yet.");
     last: "Last result: Won v Australia, 10 December." (or "Last result: no Test played yet.");
     form: "Last 5 Tests, newest first: won, won, lost, drawn, won." (only after 2 Tests or more).
     Results are always written in full words, never W, L or D. The year is added only when it is not this year. */
  function wtcBoard(j, code) {
    code = String(code || "").toUpperCase();
    function up(x) { return String(x || "").toUpperCase(); }
    var table = (j && j.table) || [], me = table.filter(function (r) { return up(r.code) === code; })[0] || null;
    var ms = ((j && j.matches) || []).filter(function (m) { return up(m.a_code) === code || up(m.b_code) === code; });
    var now = Date.now(), thisYear = (pktParts(now) || {}).year;
    function opp(m) { return wtcShort(up(m.a_code) === code ? m.b_code : m.a_code); }
    function mine(m) { return up(m.a_code) === code ? m.a : m.b; }
    function day(t, withTime) { var p = pktParts(t); if (!p) return ""; return (withTime ? p.wd + " " : "") + p.day + " " + p.month + (p.year !== thisYear ? " " + p.year : "") + (withTime ? ", " + p.time + " PKT" : ""); }
    function word(m) {
      if (m.result === "win") return m.winner === mine(m) ? "won" : "lost";
      if (m.result === "walkover") return m.winner === mine(m) ? "won by walkover" : "lost by walkover";
      return m.result === "tie" ? "tied" : m.result === "draw" ? "drawn" : "";
    }
    var open = ms.filter(function (m) { return !m.result; }).sort(function (a, b) { return new Date(a.ts) - new Date(b.ts); });
    var live = open.filter(function (m) { return new Date(m.ts).getTime() <= now; });
    var next = open.filter(function (m) { return new Date(m.ts).getTime() > now; })[0];
    var done = ms.filter(function (m) { return !!m.result; }).sort(function (a, b) { return new Date(b.ts) - new Date(a.ts); });
    var any = table.some(function (r) { return r.played > 0; }), out = { row: me };
    if (me) out.rank = (any ? "Rank " + me.rank + (me.shared ? " (shared)" : "") + " of " + table.length + ", " : "No Test has been played yet, ") + me.points + (me.points === 1 ? " point." : " points.");
    out.live = live.length ? live.map(function (m) { return "On now: v " + opp(m) + ", Test " + m.no + " of 3."; }).join(" ") : null;
    out.next = next ? "Next Test: v " + opp(next) + ", " + day(next.ts, true) + "." : "Next Test: none scheduled yet.";
    if (done.length) { var w = word(done[0]); out.last = "Last result: " + w.charAt(0).toUpperCase() + w.slice(1) + " v " + opp(done[0]) + ", " + day(done[0].ts, false) + "."; }
    else out.last = "Last result: no Test played yet.";
    var five = done.slice(0, 5);
    out.form = five.length >= 2 ? "Last " + five.length + " Tests, newest first: " + five.map(word).join(", ") + "." : null;
    return out;
  }

  window.IHCC = {
    sb: sb,
    wtcShort: wtcShort,
    pktParts: pktParts,
    pktLong: pktLong,
    wtcLastUpdated: wtcLastUpdated,
    wtcBoard: wtcBoard,
    icon: icon,
    withIcon: withIcon,
    copyText: copyText,
    shareButton: shareButton,
    plainDetail: plainDetail,
    /* short web name of a board from its code ("PHCB" gives "pakistan") */
    boardSlug: function (code) { return SLUG[String(code || "").toUpperCase()] || ""; },
    SITE: "https://handcricket-ihcc.github.io/",
    URL: URL,
    form: form,
    KEY: KEY,
    MONTHS: MONTHS,
    timedFetch: timedFetch,
    BOARDS: BOARDS,
    /* official name for a database board name ("Australia Hand Cricket Board" gives "Hand Cricket Australia") */
    /* One flag helper for every page: flag(board name or short name) gives a decorative <img> (alt empty, the board name is always written next to it), or null. */
    boardColour: function (name) {
      var cols = { "Afghanistan": "#b01e2d", "Australia": "#b8860b", "Bangladesh": "#006a4e", "England": "#c8102e", "India": "#e07b00", "Nepal": "#dc143c", "New Zealand": "#1d4e89", "Pakistan": "#01411c", "South Africa": "#007749", "Sri Lanka": "#8d153a", "UAE": "#00732f", "USA": "#3c3b6e" };
      var s = String(name || ""); for (var k in cols) if (cols.hasOwnProperty(k) && s.indexOf(k) === 0) return cols[k];
      return null;
    },
    flag: function (name) {
      var map = { "Afghanistan": "afghanistan", "Australia": "australia", "Bangladesh": "bangladesh", "England": "gb", "India": "india", "Nepal": "nepal", "New Zealand": "new-zealand", "Pakistan": "pakistan", "South Africa": "south-africa", "Sri Lanka": "sri-lanka", "UAE": "uae", "USA": "usa" };
      var s = String(name || ""), k = null;
      for (var key in map) if (map.hasOwnProperty(key) && s.indexOf(key) === 0) { k = map[key]; break; }
      if (!k) return null;
      var i = document.createElement("img"); i.src = "flags/" + k + ".svg"; i.alt = ""; i.width = 28; i.height = 20; i.className = "flagimg"; i.setAttribute("aria-hidden", "true"); i.decoding = "async";
      return i;
    },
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
    /* "5 Dec 2026, 21:15 PKT": date and time of a timestamp, always in Pakistan time (14 Dec 2026; it used the phone's own zone before) */
    when: function (d) { var x = new Date(d); return isNaN(x) ? "" : x.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" }) + " PKT"; },
    /* Status badge for a desk card (14 Dec 2026): state is "overdue", "due" (due soon) or "open". The words are on the badge,
       colour only helps. The card sentence already says the same thing, so the badge is hidden from screen readers
       (the spoken card stays exactly as it was). */
    badge: function (state) {
      var t = { overdue: "Overdue", due: "Due soon", open: "Open" }[state]; if (!t) return null;
      var b = document.createElement("span"); b.className = "stb " + state; b.textContent = t; b.setAttribute("aria-hidden", "true");
      /* round 3: a shape as well as a colour, for people who do not tell the colours apart */
      b.insertBefore(icon({ overdue: "triangle-alert", due: "clock", open: "circle" }[state]), b.firstChild); return b;
    },
    /* which badge a deadline gets: overdue when the server says so or the time has passed, due soon within 24 hours, otherwise open */
    dueState: function (due, overdue) {
      if (overdue) return "overdue";
      var t = new Date(due).getTime(); if (isNaN(t)) return "open";
      var left = t - Date.now(); return left < 0 ? "overdue" : left < 24 * 3600 * 1000 ? "due" : "open";
    },
    /* the "Signed in as" line of a desk: the office (from data-office on the panel) and the Google account */
    signedIn: function (email) {
      var OFF = { "CEO": "Chief Executive Officer", "CFO": "Chief Financial Officer", "Chairman": "Chairman", "Deputy Chairman": "Deputy Chairman", "General Secretary": "General Secretary", "Women's Director": "Women's Director" };
      var p = document.getElementById("panel"), o = p && p.getAttribute("data-office");
      return "Signed in as " + (o ? (OFF[o] || o) + ", " : "") + email;
    },
    /* Busy guard (14 Dec 2026): run an action once. While it runs the button says it is busy and a second tap does nothing,
       so a double tap cannot save twice. guard(button, async function () { ... }) */
    guard: function (btn, fn) {
      if (!btn || btn.getAttribute("aria-disabled") === "true") return Promise.resolve();
      btn.setAttribute("aria-disabled", "true"); btn.setAttribute("aria-busy", "true");
      function done() { if (btn.isConnected) { btn.removeAttribute("aria-disabled"); btn.removeAttribute("aria-busy"); } }
      var p; try { p = Promise.resolve(fn()); } catch (e) { done(); return Promise.reject(e); }
      return p.then(function (v) { done(); return v; }, function (e) { done(); throw e; });
    },
    /* "2026-12-05" becomes "5 December 2026" */
    fmtDate: function (v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ""); return m ? (parseInt(m[3], 10) + " " + MONTHS[parseInt(m[2], 10) - 1] + " " + m[1]) : ""; },
    /* "21:15:00" becomes "9:15 PM" */
    fmtTime: function (v) { var m = /^(\d{2}):(\d{2})/.exec(v || ""); if (!m) return ""; var h = parseInt(m[1], 10), ap = h >= 12 ? "PM" : "AM"; h = h % 12; if (h === 0) h = 12; return h + ":" + m[2] + " " + ap; },
    /* player line used in series messages */
    pf: function (p) { return "Display name: " + p.display_name + ".. Real name: " + p.real_name + ".."; },
    /* yes or no question (uses the page dialog when it is loaded) */
    ask: function (q, yes, no, o) { return window.IHCCDialog ? window.IHCCDialog.ask(q, yes, no, o) : Promise.resolve(window.confirm(q)); },
    /* readable text for an error */
    errText: function (e) { return window.IHCCErr.text(e); },
    /* throw when a result failed only because of the network, so the page can show Try again */
    netCheck: function (r) { if (r && r.error && window.IHCCLoad.isNetwork(r.error)) throw r.error; },
    /* the status line of a page (element with id "status") */
    say: say
  };
}());
