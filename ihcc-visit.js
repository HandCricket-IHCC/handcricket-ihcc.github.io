/* IHCC visit record (14 Dec 2026). One line per page view, written to the IHCC database, only to improve the website.
   Saved: page, where the visitor came from, IP address, country and city (the server reads these from the request), device, browser,
   Android or other system version, screen size, language, time on the page, how far the page was scrolled, which buttons were pressed
   and which errors happened. Never saved: anything typed into a form, passwords, names, Gmail addresses, sign-in codes.
   The page address is kept without its sign-in parameters. A random number kept in the visitor's own browser tells a new visitor from a returning one.
   The server side is in sql/2026-12-14_visits_analytics.sql (track_visit, track_visit_end). Nothing here may stop or slow down a page: every step is wrapped. */
(function () {
  "use strict";
  if (window.IHCCVisit || /^(localhost|127\.|\[::1\])/.test(location.hostname)) return;
  var URL_ = "https://krkrpcnovdobnscknfnw.supabase.co", KEY = "sb_publishable_ZUJcEJgLgksBWY5Y3NUdKQ_xNIvs6t4";
  var events = [], visitId = null, visitor = "", sent = 0, shownMs = 0, shownAt = 0, maxScroll = 0;

  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* storage may be blocked */ } return null; }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } return null; }
  function rnd() {
    try { var a = new Uint8Array(8); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }
    catch (e) { return String(Math.random()).slice(2, 18); }
  }
  function cap(s, n) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n); }
  function post(fn, body, wait) {
    try {
      var p = fetch(URL_ + "/rest/v1/rpc/" + fn, { method: "POST", keepalive: true,
        headers: { "apikey": KEY, "Authorization": "Bearer " + KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) });
      return wait ? p.then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }) : (p.catch(function () {}), null);
    } catch (e) { return null; }
  }

  function pagePath() {
    var q = "", m = /[?&]board=([A-Za-z0-9_-]{1,12})/.exec(location.search);
    if (m) q = "?board=" + m[1];
    return cap(location.pathname + q, 300);
  }
  function referrer() {
    try { if (!document.referrer) return ""; var u = new window.URL(document.referrer); if (u.host === location.host) return ""; return cap(u.host + u.pathname, 300); } catch (e) { return ""; }
  }
  function utm() {
    try { var p = new URLSearchParams(location.search), o = []; ["utm_source", "utm_medium", "utm_campaign"].forEach(function (k) { if (p.get(k)) o.push(k.slice(4) + "=" + cap(p.get(k), 40)); }); return o.join("&"); } catch (e) { return ""; }
  }
  function parseUA(ua, hi) {
    var o = { br: "Other", brv: "", os: "Other", osv: "", model: "", dev: /Mobi|Android.*Mobile|iPhone/i.test(ua) ? "mobile" : /iPad|Tablet|Android/i.test(ua) ? "tablet" : "desktop" };
    var m;
    if ((m = /SamsungBrowser\/([\d.]+)/.exec(ua))) { o.br = "Samsung Internet"; o.brv = m[1]; }
    else if ((m = /Edg(?:A|iOS)?\/([\d.]+)/.exec(ua))) { o.br = "Edge"; o.brv = m[1]; }
    else if ((m = /OPR\/([\d.]+)/.exec(ua))) { o.br = "Opera"; o.brv = m[1]; }
    else if ((m = /(?:Chrome|CriOS)\/([\d.]+)/.exec(ua))) { o.br = "Chrome"; o.brv = m[1]; }
    else if ((m = /(?:Firefox|FxiOS)\/([\d.]+)/.exec(ua))) { o.br = "Firefox"; o.brv = m[1]; }
    else if ((m = /Version\/([\d.]+).*Safari/.exec(ua))) { o.br = "Safari"; o.brv = m[1]; }
    if (hi && hi.uaFullVersion && o.br === "Chrome") o.brv = hi.uaFullVersion;
    if ((m = /Android ([\d.]+)/.exec(ua))) { o.os = "Android"; o.osv = m[1]; }
    else if ((m = /(?:iPhone|CPU) OS ([\d_]+)/.exec(ua))) { o.os = "iOS"; o.osv = m[1].replace(/_/g, "."); }
    else if (/Windows NT/.test(ua)) { o.os = "Windows"; o.osv = (/Windows NT ([\d.]+)/.exec(ua) || [])[1] || ""; }
    else if (/Mac OS X/.test(ua)) { o.os = "macOS"; }
    else if (/CrOS/.test(ua)) { o.os = "ChromeOS"; }
    else if (/Linux/.test(ua)) { o.os = "Linux"; }
    if ((m = /Android [\d.]+; ([^;)]+?)(?: Build|\))/.exec(ua)) && m[1] !== "K") o.model = m[1].trim();
    if (hi) {
      if (hi.model) o.model = hi.model;
      if (hi.platformVersion && (o.os === "Android" || o.os === "Windows")) o.osv = String(hi.platformVersion).split(".")[0] === "0" && o.os === "Windows" ? o.osv : String(hi.platformVersion).replace(/(\.0)+$/, "");
    }
    return o;
  }

  function send() {
    var firstTime = !ls("ihcc_vid");
    visitor = ls("ihcc_vid") || rnd(); if (firstTime) ls("ihcc_vid", visitor);
    var sid = ss("ihcc_sid") || rnd(); ss("ihcc_sid", sid);
    var hiP = Promise.resolve({});
    try { if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) hiP = navigator.userAgentData.getHighEntropyValues(["model", "platformVersion", "uaFullVersion"]).catch(function () { return {}; }); } catch (e) { /* ignore */ }
    var t = new Promise(function (res) { setTimeout(function () { res({}); }, 1500); });
    Promise.race([hiP, t]).then(function (hi) {
      var ua = navigator.userAgent || "", d = parseUA(ua, hi), c = navigator.connection || {};
      var body = { p: {
        v: visitor, s: sid, path: pagePath(), ref: referrer(), utm: utm(), ua: cap(ua, 400), br: d.br, brv: d.brv, os: d.os, osv: d.osv, model: d.model, dev: d.dev,
        scr: screen.width + "x" + screen.height, vp: window.innerWidth + "x" + window.innerHeight, lang: cap(navigator.language, 20),
        tz: (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return ""; } })(),
        net: cap(c.effectiveType || "", 20), theme: cap(ls("ihcc-theme") || "", 20), ts: cap(ls("ihcc-text") || "", 20),
        ret: !firstTime, bot: /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp/i.test(ua) } };
      var pr = post("track_visit", body, true);
      if (pr) pr.then(function (id) { if (typeof id === "number") visitId = id; });
    });
  }

  function event(k, l) { if (events.length < 50) events.push({ k: k, l: cap(l, 60) }); }
  function tick() { var n = Date.now(); if (shownAt) shownMs += n - shownAt; shownAt = document.visibilityState === "visible" ? n : 0; }
  function end() {
    if (sent >= 6 || visitId === null) return;
    tick(); if (shownMs < 500 && !events.length) return;
    sent++;
    post("track_visit_end", { p_id: visitId, p_visitor: visitor, p_seconds: Math.round(shownMs / 1000), p_scroll: maxScroll, p_events: events }, false);
  }

  document.addEventListener("click", function (e) {
    try {
      var b = e.target && e.target.closest ? e.target.closest("button, a, [role=button]") : null; if (!b) return;
      var l = b.getAttribute("aria-label") || b.textContent || b.getAttribute("href") || "";
      event("click", (b.tagName === "A" ? "link: " : "button: ") + l);
    } catch (x) { /* ignore */ }
  }, true);
  window.addEventListener("scroll", function () {
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    if (max > 0) { var p = Math.round(100 * (window.pageYOffset || h.scrollTop) / max); if (p > maxScroll) maxScroll = Math.min(100, p); }
  }, { passive: true });
  window.addEventListener("error", function (e) { var n = 0; events.forEach(function (x) { if (x.k === "error") n++; }); if (n < 10) event("error", (e.message || "error") + " @" + String(e.filename || "").split("/").pop() + ":" + (e.lineno || 0)); });
  window.addEventListener("unhandledrejection", function (e) { event("error", "promise: " + cap(e.reason && (e.reason.message || e.reason), 80)); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") { tick(); end(); } else { shownAt = Date.now(); } });
  window.addEventListener("pagehide", end);
  shownAt = document.visibilityState === "visible" ? Date.now() : 0;

  window.IHCCVisit = { event: event };
  try { send(); } catch (e) { /* the page must never break because of this */ }
})();
