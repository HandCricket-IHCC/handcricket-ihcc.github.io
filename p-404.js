/* "Page not found" helper (14 Dec 2026).
   1. Known old or common addresses go straight to the right page, so the visitor never sees "Page not found"
      (for example /series-proposal opens /series, /points-table opens /wtc-table, /Constitution opens /constitution).
   2. Otherwise the page says which address was opened, under the sentence "We could not find this page.",
      and offers the Search IHCC box and the six main pages.
   clean-url.js (loaded first) already turns /page into /page.html when that page exists. */
(function () {
  "use strict";
  var PAGES = ["accessibility", "board", "boards", "complaint", "constitution", "contact", "core", "directors-result", "elections", "election", "faq",
    "keyboard-shortcuts", "news", "nominations", "playing-regulations", "playing-regulations-hindi", "playing-regulations-roman-urdu", "playing-regulations-urdu",
    "privacy", "register", "result", "rulebook", "series", "squad", "wtc", "wtc-groups", "wtc-results", "wtc-rules", "wtc-series", "wtc-table", "wtc-upcoming"];
  var OLD = {
    "index": "/", "home": "/", "about": "/", "about-us": "/", "ihcc": "/",
    "series-proposal": "/series", "series-proposals": "/series",
    "constitution-draft": "/constitution", "constitution-draft-6": "/constitution", "ihcc-constitution": "/constitution",
    "rulebook-draft": "/rulebook", "rulebook-draft-5": "/rulebook", "rule-book": "/rulebook", "rules": "/rulebook",
    "playing-regulations-draft": "/playing-regulations", "regulations": "/playing-regulations", "playing-rules": "/playing-regulations",
    "board-sample-sa-k7q2": "/boards", "squads": "/boards", "teams": "/boards", "members": "/boards", "member-boards": "/boards", "join": "/boards",
    "points-table": "/wtc-table", "table": "/wtc-table", "standings": "/wtc-table", "wtc-points-table": "/wtc-table",
    "fixtures": "/wtc-upcoming", "schedule": "/wtc-upcoming", "matches": "/wtc-upcoming", "upcoming": "/wtc-upcoming", "results": "/wtc-results",
    "contact-us": "/contact", "help": "/contact", "privacy-policy": "/privacy", "questions": "/faq", "announcements": "/news"
  };
  var path = location.pathname || "/";
  var key = decodeURIComponent(path).toLowerCase().replace(/\/+$/, "").replace(/^\/+/, "").replace(/\.(html?|txt|php)$/, "");
  var to = null;
  if (OLD.hasOwnProperty(key)) to = OLD[key];
  else if (PAGES.indexOf(key) >= 0) to = "/" + key;                 /* wrong capital letters or a "/" at the end */
  else if (/^b\/[a-z-]+$/.test(key)) to = "/boards";                 /* a board share address that does not exist */
  if (to && to !== path) {
    var qs = (location.search || "").replace(/([?&])nf=1(&|$)/, "$1").replace(/[?&]$/, "");
    location.replace(to + qs + (location.hash || ""));
    return;
  }
  var box = document.getElementById("nfAddr"), sp = document.getElementById("nfPath");
  if (box && sp) {
    var shown = location.host + path + (location.search || "").replace(/([?&])nf=1(&|$)/, "$1").replace(/[?&]$/, "");
    sp.textContent = shown.length > 120 ? shown.slice(0, 117) + "..." : shown;
    box.hidden = false;
  }
})();
