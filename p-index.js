/* Home motion (14 Dec 2026, round 3).
   countUp: an "IHCC at a glance" number counts up from 0 in about one second when it comes into view. A screen reader
   only ever gets the final number (it sits in a hidden-from-the-eye span; the moving digits are hidden from it).
   rise: cards fade up softly as they come into view. Nothing moves when the phone asks for less motion, and nothing is
   hidden if this script does not run. */
var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
function countUp(b, n) {
  if (!b) return;
  b.textContent = "";
  var real = document.createElement("span"); real.className = "offscreen"; real.textContent = String(n);
  var shown = document.createElement("span"); shown.setAttribute("aria-hidden", "true"); shown.textContent = reduceMotion ? String(n) : "0";
  b.appendChild(real); b.appendChild(shown);
  if (reduceMotion || !(n > 0)) return;
  function run() {
    var t0 = null, dur = 1000;
    function step(t) { if (t0 === null) t0 = t; var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); shown.textContent = String(Math.round(n * e)); if (k < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  if (!("IntersectionObserver" in window)) { run(); return; }
  var io = new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; })) { io.disconnect(); run(); } }, { threshold: 0.4 });
  io.observe(b);
}
(function () {
  var first = document.querySelector(".stats .stat b");
  if (first && /^\d+$/.test(first.textContent)) countUp(first, parseInt(first.textContent, 10));
  if (reduceMotion || !("IntersectionObserver" in window)) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  function watch(root) {
    (root || document).querySelectorAll("main.home .bcard, main.home .mcc, main.home .newsgrid article, main.home .formats li, main.home .timeline li, main.home .tile, main.home .joinstrip, main.home .appcard").forEach(function (n) {
      if (n.classList.contains("rise")) return;
      var r = n.getBoundingClientRect(); if (r.top < window.innerHeight) return; /* what is already on screen does not move */
      n.classList.add("rise"); io.observe(n);
    });
  }
  window.IHCCRise = watch;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { watch(); }); else watch();
}());

(function () {
  var API = window.IHCC.rpcUrl("public_board_progress");
  var KEY = window.IHCC.KEY, MIN = 12;
  function draw(rows) {
    var by = {}, done = 0, total = 0;
    rows.forEach(function (r) { by[String(r.board).replace(/ Hand Cricket Board$/, "")] = r; });
    document.querySelectorAll("#bgrid .bcard").forEach(function (li) {
      var r = by[li.getAttribute("data-board")]; if (!r) { li.style.display = "none"; li.setAttribute("aria-hidden", "true"); return; }
      var c = r.count || 0; total += c; var full = c >= MIN; if (full) done++;
      li.querySelector(".st").textContent = full ? "Squad list complete: " + c + " players" : (c === 0 ? "Squad list: not started" : "Squad list: " + c + " of " + MIN + " players");
      li.querySelector(".bar i").style.width = Math.min(100, Math.round(c / MIN * 100)) + "%";
      if (r.new_code && !li.querySelector("a")) {
        var nm = li.querySelector("strong").textContent, a = document.createElement("a");
        a.href = "board?board=" + encodeURIComponent(r.new_code); a.textContent = "Open the board page"; a.style.fontWeight = "700";
        a.setAttribute("aria-label", "Open the board page of " + nm);
        li.insertBefore(a, li.querySelector(".bar"));
      }
    });
    if (done > 0) {
      countUp(document.getElementById("doneN"), done); document.getElementById("doneN").parentNode.hidden = false;
      document.getElementById("doneL").textContent = done === 1 ? "board has completed its squad list" : "boards have completed their squad list";
    }
    if (total > 0) {
      countUp(document.getElementById("playN"), total); document.getElementById("playN").parentNode.hidden = false;
      document.getElementById("playL").textContent = total === 1 ? "player registered so far" : "players registered so far";
    }
  }
  window.IHCC.timedFetch(API, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: "{}" })
    .then(function (r) { return r.json(); }).then(function (d) { if (Array.isArray(d)) draw(d); }).catch(function () {});
})();

(function () {
  var grid = document.querySelector(".newsgrid");
  if (!grid || !window.IHCCNews) return;
  IHCCNews.load(function (items) {
    grid.textContent = "";
    items.slice(0, 3).forEach(function (n) {
      var art = document.createElement("article");
      var t = document.createElement("time"); t.setAttribute("datetime", n.published_on); t.textContent = IHCCNews.fmtDate(n.published_on); art.appendChild(t);
      var h = document.createElement("h3"); h.textContent = n.title; art.appendChild(h);
      var first = String(n.body || "").split(/\n\s*\n/)[0].replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
      if (first.length > 200) first = first.slice(0, 197).replace(/\s+\S*$/, "") + "...";
      var p = document.createElement("p"); p.textContent = first; art.appendChild(p);
      grid.appendChild(art);
    });
  });
})();

/* Match Centre: a match on now, the next Test with a countdown, the latest result and the top of the WTC table.
   Round 3 (14 Dec 2026):
   - "On now" from a match's start time until its result is entered: "On now: A v B, Test 2 of 3." with a green dot;
     the words say it, the dot only helps.
   - Next Test: date and time in Pakistan time (PKT) and "Starts in 18 days" (or hours and minutes on the day). The
     countdown changes every minute without reloading, and is not announced again and again by a screen reader (no live
     region); it is simply read when the person reaches it. When the start time comes the card moves to "On now".
   - Lucide icons beside each card title (decoration only).
   - Grey placeholder cards while loading, hidden from screen readers; if the data does not come the section stays
     hidden, as before. */
(function () {
  var sec = document.getElementById("mc"), grid = document.getElementById("mcgrid");
  if (!sec || !grid || !window.IHCC) return;
  var el = window.IHCC.el, data = null, timer = null;
  function pktWhen(t) {
    try { return new Date(t).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Karachi" }).replace(/\b(am|pm)\b/, function (x) { return x.toUpperCase(); }) + " PKT"; } catch (e) { return ""; }
  }
  function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }
  function startsIn(ms) {
    if (ms <= 60000) return "Starting now.";
    var min = Math.floor(ms / 60000), d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60;
    if (d >= 2) return "Starts in " + plural(d, "day", "days") + ".";
    if (d === 1) return "Starts in 1 day" + (h ? " and " + plural(h, "hour", "hours") : "") + ".";
    if (h) return "Starts in " + plural(h, "hour", "hours") + (m ? " and " + plural(m, "minute", "minutes") : "") + ".";
    return "Starts in " + plural(m, "minute", "minutes") + ".";
  }
  function card(title, icon, cls) { var c = el("div", null, "mcc " + (cls || "")); c.appendChild(window.IHCC.withIcon(el("h3", title), icon)); grid.appendChild(c); return c; }
  function line(m) { return m.a_display + " v " + m.b_display + ", Test " + m.no + " of 3"; }
  function show(j) {
    var ms = (j && j.matches) || [], tb = (j && j.table) || [], now = Date.now();
    var open = ms.filter(function (m) { return !m.result; }).sort(function (a, b) { return new Date(a.ts) - new Date(b.ts); });
    var live = open.filter(function (m) { return new Date(m.ts).getTime() <= now; });
    var up = open.filter(function (m) { return new Date(m.ts).getTime() > now; })[0];
    var done = ms.filter(function (m) { return !!m.result; }).sort(function (a, b) { return new Date(b.ts) - new Date(a.ts); })[0];
    grid.textContent = "";
    if (!live.length && !up && !done && !tb.length) return false;
    if (live.length) {
      var o = card("On now", "circle-dot", "mclive");
      live.forEach(function (m) { var p = el("p", null, "mcl"); p.appendChild(el("span", null, "livedot")); p.lastChild.setAttribute("aria-hidden", "true"); p.appendChild(document.createTextNode("On now: " + line(m) + ".")); o.appendChild(p); });
      o.appendChild(el("p", "The result is added when the match ends.", "mcm"));
      var a0 = el("a", "All fixtures"); a0.href = "wtc-upcoming"; o.appendChild(a0);
    }
    if (up) {
      var c = card("Next Test", "calendar"); c.appendChild(el("p", up.a_display + " v " + up.b_display, "mcl"));
      c.appendChild(el("p", pktWhen(up.ts), "mcm"));
      var cd = el("p", startsIn(new Date(up.ts).getTime() - now), "mccount"); cd.setAttribute("data-ts", up.ts); c.appendChild(cd);
      var a = el("a", "All upcoming Tests"); a.href = "wtc-upcoming"; c.appendChild(a);
    }
    if (done) { var d = card("Latest result", "trophy"); var w = done.winner === done.a ? done.a_display : done.b_display;
      d.appendChild(el("p", done.a_display + " v " + done.b_display, "mcl"));
      d.appendChild(el("p", done.result === "win" || done.result === "walkover" ? w + " won" : done.result === "tie" ? "Tied" : "Drawn", "mcm"));
      var a2 = el("a", "All results"); a2.href = "wtc-results"; d.appendChild(a2); }
    var any = tb.some(function (r) { return r.played > 0; });
    if (tb.length && any) { var t = card("WTC top 6", "list-ordered", "mcwide"), ol = el("ol", null, "mctop");
      tb.slice(0, 6).forEach(function (r) { var li = el("li"); var bb = window.IHCC.BOARDS.filter(function (b) { return b.code === r.code; })[0]; var f = window.IHCC.flag(bb ? bb.name : r.display); if (f) li.appendChild(f); li.appendChild(el("span", r.display, "mcn")); li.appendChild(el("b", r.points + " pts")); ol.appendChild(li); });
      t.appendChild(ol); var a3 = el("a", "Full points table"); a3.href = "wtc-table"; t.appendChild(a3); }
    return true;
  }
  /* every minute: only the countdown words change; when the next Test starts, the cards are drawn again
     (only if focus is not inside them, so nobody loses their place) */
  function tick() {
    if (!data) return;
    var cd = grid.querySelector(".mccount"), now = Date.now();
    if (!cd) return;
    var left = new Date(cd.getAttribute("data-ts")).getTime() - now;
    if (left <= 0 && !grid.contains(document.activeElement)) { show(data); return; }
    var t = startsIn(left); if (cd.textContent !== t) cd.textContent = t;
  }
  /* the same grey shapes as ihcc-load.js (the home page does not load that file) */
  var sk = el("div", null, "skel skel-cards"); sk.setAttribute("aria-hidden", "true");
  for (var k = 0; k < 3; k++) sk.appendChild(el("span", null, "skb"));
  if (sk) { grid.appendChild(sk); sec.setAttribute("aria-hidden", "true"); sec.hidden = false; }
  function finish(ok) {
    if (sk) { sk.remove(); sk = null; }
    sec.removeAttribute("aria-hidden");
    sec.hidden = !ok;
    if (ok && !timer) timer = setInterval(tick, 60000);
  }
  window.IHCC.timedFetch(window.IHCC.rpcUrl("public_wtc"), { method: "POST", headers: { apikey: window.IHCC.KEY, "Content-Type": "application/json" }, body: "{}" })
    .then(function (r) { return r.json(); }).then(function (j) { data = j; finish(show(j)); myBoardCard(j); }).catch(function () { finish(false); myBoardCard(null); });
}());

/* "My board" (14 Dec 2026, round 4). A person who pressed "Make this my board" on a board page (kept on this device
   only, no sign-in) sees this card below the Match Centre: "My board: Pakistan", then one line each for the rank and
   points, the next Test and the last result, and a link to the board page. Nothing changes for anyone else. */
function myBoardCard(j) {
  var sec = document.getElementById("myBoard"), box = document.getElementById("myBoardBox"); if (!sec || !box || !window.IHCC) return;
  var code = ""; try { code = (localStorage.getItem("ihcc-my-board") || "").toUpperCase(); } catch (e) {}
  var b = code && window.IHCC.BOARDS.filter(function (x) { return x.code === code; })[0];
  if (!b) { sec.hidden = true; return; }
  var el = window.IHCC.el, name = window.IHCC.wtcShort(code);
  document.getElementById("mybName").textContent = "My board: " + name;
  box.textContent = "";
  if (j && Array.isArray(j.table)) {
    var wb = window.IHCC.wtcBoard(j, code);
    if (!wb.row) box.appendChild(el("p", "Not in the current World Test Championship cycle."));
    else [wb.rank, wb.live, wb.next, wb.last].forEach(function (t) { if (t) box.appendChild(el("p", t)); });
  } else box.appendChild(el("p", "The World Test Championship could not be loaded just now."));
  var a = el("a", "Open the " + b.display + " page"); a.href = "board?board=" + encodeURIComponent(code);
  var p = el("p", null, "more"); p.appendChild(a); box.appendChild(p);
  sec.hidden = false;
}

/* Home "On this page" (14 Dec 2026, round 4): one link for each part of the home page, right after the top part, like
   the board page. Small round buttons in one row for the eye (the row scrolls sideways on a phone). A link moves the
   focus to the heading of that part, below the sticky site bar. Links to parts that are hidden (Match Centre before it
   loads, My board when none is chosen, the app card when IHCC is already installed) are hidden too. */
(function () {
  var nav = document.getElementById("homeJump"); if (!nav) return;
  function sync() {
    nav.querySelectorAll("li[data-for]").forEach(function (li) { var t = document.getElementById(li.getAttribute("data-for")); li.hidden = !t || t.hidden || t.getAttribute("aria-hidden") === "true"; });
  }
  nav.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a"); if (!a) return;
    var id = (a.getAttribute("href") || "").replace(/^#/, ""), h = id && document.getElementById(id); if (!h) return;
    e.preventDefault();
    try { history.pushState(null, "", "#" + id); } catch (x) {}
    h.setAttribute("tabindex", "-1");
    h.scrollIntoView({ block: "start" });
    try { h.focus({ preventScroll: true }); } catch (x) { h.focus(); }
  });
  sync();
  if (typeof MutationObserver !== "undefined") new MutationObserver(sync).observe(document.getElementById("main"), { attributes: true, attributeFilter: ["hidden", "aria-hidden"], subtree: true });
}());

/* "Get the IHCC app on your phone" (14 Dec 2026, round 3). The card is always on the home page, below the Match Centre
   (there is no "Not now"); it is hidden only when IHCC is already installed and open as an app on this phone.
   - Android (Chrome and others): the Install button opens the phone's own install question. If the person says no,
     the card simply stays.
   - iPhone and iPad: Safari has no install button, so the card gives the two steps.
   - Other browsers: the line "In your browser's menu, choose Install app or Add to Home screen." stays. */
(function () {
  var card = document.getElementById("appCard"); if (!card) return;
  var btn = document.getElementById("installBtn"), how = document.getElementById("installHow"), msg = document.getElementById("installMsg"), ask = null;
  function installed() {
    try { if (window.matchMedia("(display-mode: standalone), (display-mode: minimal-ui), (display-mode: fullscreen)").matches) return true; } catch (e) {}
    return window.navigator.standalone === true;
  }
  if (installed()) { card.hidden = true; return; }
  var ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (ios) {
    how.textContent = "";
    how.appendChild(document.createTextNode("1. In Safari, tap the Share button (the square with an arrow)."));
    how.appendChild(document.createElement("br"));
    how.appendChild(document.createTextNode("2. Choose Add to Home Screen, then Add."));
  }
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); ask = e;
    btn.hidden = false; how.hidden = true;
  });
  btn.addEventListener("click", function () {
    if (!ask) return;
    var p = ask; ask = null;
    p.prompt();
    Promise.resolve(p.userChoice).then(function (c) {
      if (!c || c.outcome !== "accepted") { msg.textContent = "Not installed. You can install it later from this card."; btn.hidden = true; how.hidden = false; }
    }, function () {});
  });
  window.addEventListener("appinstalled", function () {
    btn.hidden = true; how.hidden = true; msg.textContent = "The IHCC app is installed. You can open it from your home screen.";
    setTimeout(function () { card.hidden = true; }, 8000);
  });
}());
