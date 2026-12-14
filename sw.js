/* IHCC offline helper (service worker), added 14 Dec 2026.
   It lets these 8 pages open without internet: the home page, the Constitution, the Rule Book,
   the Playing Regulations (English, Roman Urdu, Urdu, Hindi) and the FAQ.

   WHAT IS SAVED ON THE PHONE
   - The 8 pages above. Network first: when the internet works, the page always comes fresh from the
     site (wait up to 4 seconds) and the fresh copy replaces the saved one. When there is no internet,
     or the site does not answer in 4 seconds, the saved copy is shown, with a hidden mark
     <meta name="ihcc-offline" content="date saved"> so that menu.js can show the line
     "You are offline. This is the saved copy from ...". All 8 are saved once when this file installs.
     /constitution and /constitution.html are one page; anything after ? is ignored for these pages.
   - The style, script, font and picture files of this site (.css and .js with ?v=, .woff2, .svg, .png,
     .ico, manifest.webmanifest). A file with ?v= never changes (a change gives it a new ?v=), so the
     saved copy is used straight away. A file without ?v= (fonts, flags, icons) is shown from the saved
     copy and refreshed in the background.

   WHAT IS NEVER SAVED (always goes to the internet unchanged)
   - Every other page: WTC, squads, boards, desks, election, admin, register, nominations, news and so on.
   - Every request to Supabase (krkrpcnovdobnscknfnw.supabase.co) or any other website.
   - Data files such as events.json, every request that is not a plain GET, and this file itself.
   So live data (results, tables, squads, votes) is never shown from a saved copy.

   NEW VERSION: change VERSION below only when this file's rules change. The phone picks up the new
   file by itself, the new version takes over at once and the old saved copies are deleted. */
"use strict";

const VERSION = "ihcc-v1-2026-12-14";
const PAGE_CACHE = VERSION + "-pages";
const FILE_CACHE = VERSION + "-files";
const WAIT_MS = 4000;
const PAGES = ["/", "/constitution", "/rulebook", "/playing-regulations", "/playing-regulations-roman-urdu",
  "/playing-regulations-urdu", "/playing-regulations-hindi", "/faq"];
const STATIC = /\.(css|js|woff2|svg|png|ico|webmanifest)$/i;

/* "/constitution.html", "/constitution" -> "/constitution"; "/index.html", "/index" -> "/". null when not one of the 8. */
function pageKey(url) {
  if (url.origin !== self.location.origin) return null;
  let p = url.pathname.replace(/\.html$/i, "");
  if (p === "" || p === "/index") p = "/";
  return PAGES.indexOf(p) >= 0 ? p : null;
}

/* a site file we may save: same site, a style/script/font/picture, never this worker, scripts and styles only with ?v= */
function isStatic(url) {
  if (url.origin !== self.location.origin || url.pathname === "/sw.js" || !STATIC.test(url.pathname)) return false;
  if (/\.(css|js)$/i.test(url.pathname)) return url.searchParams.has("v");
  return true;
}

function good(res) { return res && res.status === 200 && res.type === "basic"; }

/* let background work finish after the answer is sent (never throws) */
function keep(event, p) { try { event.waitUntil(p.catch(function () {})); } catch (e) {} }

/* keep a page copy with the time it was saved (header x-ihcc-saved) */
async function savePage(key, res) {
  const body = await res.blob();
  const headers = new Headers();
  headers.set("Content-Type", res.headers.get("Content-Type") || "text/html; charset=utf-8");
  headers.set("x-ihcc-saved", new Date().toISOString());
  const cache = await caches.open(PAGE_CACHE);
  await cache.put(self.location.origin + key, new Response(body, { status: 200, headers: headers }));
}

/* the saved copy, with the offline mark put in just before </head> */
async function offlineCopy(saved) {
  const html = await saved.text();
  const when = saved.headers.get("x-ihcc-saved") || "";
  const mark = '<meta name="ihcc-offline" content="' + when.replace(/[^0-9TZ:.\-]/g, "") + '">\n';
  const i = html.search(/<\/head>/i);
  const out = i >= 0 ? html.slice(0, i) + mark + html.slice(i) : mark + html;
  return new Response(out, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

/* keep a site file; drop older copies of the same file with another ?v= so the store does not grow */
async function saveFile(req, res) {
  const cache = await caches.open(FILE_CACHE);
  const url = new URL(req.url);
  if (url.search) {
    const old = await cache.keys();
    await Promise.all(old.filter(function (k) { const u = new URL(k.url); return u.pathname === url.pathname && u.search !== url.search; })
      .map(function (k) { return cache.delete(k); }));
  }
  await cache.put(req.url, res);
}

/* one of the 8 pages was opened: internet first, saved copy when offline or after 4 seconds */
function servePage(event, key) {
  let saving = Promise.resolve();
  const net = fetch(event.request).then(function (res) {
    if (good(res)) saving = savePage(key, res.clone()).catch(function () {});
    return res;
  });
  keep(event, net.then(function () { return saving; }));
  const savedP = caches.open(PAGE_CACHE).then(function (c) { return c.match(self.location.origin + key); }).catch(function () { return undefined; });

  return new Promise(function (resolve, reject) {
    let done = false;
    function useSaved(orElse) {
      savedP.then(function (saved) {
        if (done) return;
        if (saved) { done = true; resolve(offlineCopy(saved)); }
        else if (orElse) { done = true; orElse(); }
      });
    }
    const timer = setTimeout(function () { useSaved(null); }, WAIT_MS);
    net.then(function (res) {
      clearTimeout(timer);
      if (done) return;
      if (res.status >= 500) { useSaved(function () { resolve(res); }); return; }
      done = true; resolve(res);
    }, function (e) {
      clearTimeout(timer);
      useSaved(function () { reject(e); });
    });
  });
}

/* a site file: saved copy first; files without ?v= are refreshed in the background */
async function serveFile(event) {
  const req = event.request;
  const cache = await caches.open(FILE_CACHE);
  const hit = await cache.match(req.url);
  const refresh = function () {
    return fetch(req).then(function (res) {
      if (good(res)) keep(event, saveFile(req, res.clone()));
      return res;
    });
  };
  if (hit) {
    if (!new URL(req.url).searchParams.has("v")) keep(event, refresh());
    return hit;
  }
  return refresh();
}

/* on install: save the 8 pages and the style, script, font and picture files they use. One failure does not stop the rest. */
async function saveAll() {
  const files = new Set();
  await Promise.allSettled(PAGES.map(async function (p) {
    const res = await fetch(p, { cache: "no-cache" });
    if (!good(res)) return;
    const html = await res.clone().text();
    await savePage(p, res);
    const re = /\b(?:href|src)="([^"#]+)"/g;
    let m;
    while ((m = re.exec(html))) {
      try { const u = new URL(m[1], self.location.origin + p); if (isStatic(u)) files.add(u.href); } catch (e) {}
    }
  }));
  /* fonts and pictures named inside the style files */
  const cssFiles = Array.from(files).filter(function (f) { return /\.css$/i.test(new URL(f).pathname); });
  await Promise.allSettled(cssFiles.map(async function (f) {
    const res = await fetch(f);
    if (!good(res)) return;
    const css = await res.text();
    const re = /url\(\s*["']?([^"')]+)["']?\s*\)/g;
    let m;
    while ((m = re.exec(css))) {
      try { const u = new URL(m[1], f); if (isStatic(u)) files.add(u.href); } catch (e) {}
    }
  }));
  const cache = await caches.open(FILE_CACHE);
  await Promise.allSettled(Array.from(files).map(async function (f) {
    if (await cache.match(f)) return;
    const res = await fetch(f);
    if (good(res)) await cache.put(f, res);
  }));
}

self.addEventListener("install", function (event) {
  self.skipWaiting();
  event.waitUntil(saveAll().catch(function () {}));
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (names) {
    return Promise.all(names.filter(function (n) { return n.indexOf("ihcc-") === 0 && n.indexOf(VERSION + "-") !== 0; })
      .map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (event) {
  const req = event.request;
  if (req.method !== "GET") return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    const key = pageKey(url);
    if (key) event.respondWith(servePage(event, key));
    return;
  }
  if (isStatic(url)) event.respondWith(serveFile(event));
});
