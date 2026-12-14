/* Search IHCC (14 Dec 2026). One box on the home page, the Member Boards page and the "Page not found" page.
   It searches, all at once:
   - players, by asking the database (public_player_search, at most about 20 searches a minute for each visitor);
     only the display name, the real name, the board and the place in the squad are shown, as before;
   - the Member Boards, every clause of the Constitution, the Rule Book and the Playing Regulations, every FAQ question,
     the news and the main pages, from search-index.json (made by tools/searchindex.py).
   The status line says what was found ("Found 2 players and 5 rules for wtc."), then the results follow under one heading
   for each kind, each result one line and one link. Nothing new was added to the menu or the top bar. */
(function () {
  "use strict";
  var form = document.getElementById("sform"), q = document.getElementById("sq"), stat = document.getElementById("sstat"), out = document.getElementById("sres");
  if (!form || !q || !stat || !out) return;
  var API = window.IHCC.rpcUrl("public_player_search"), KEY = window.IHCC.KEY;
  var MAX = 8;
  var GROUPS = [
    ["p", "Players", "player", "players"],
    ["b", "Member Boards", "board", "boards"],
    ["r", "Rules: Constitution, Rule Book and Playing Regulations", "rule", "rules"],
    ["q", "Questions and answers", "question", "questions"],
    ["n", "News", "news item", "news items"],
    ["g", "Pages", "page", "pages"]
  ];
  var busy = false, idxPromise = null;
  function index() {
    if (!idxPromise) idxPromise = window.IHCC.timedFetch("/search-index.json", {}).then(function (r) { if (!r.ok) throw new Error("index " + r.status); return r.json(); })
      .then(function (d) {
        return (d && d.items || []).map(function (it) {
          /* t: the words that count most; k: more words; l: the document's name (a clause is never found by its document's name alone) */
          var title = it.l ? (it.x || "") + " " + it.n.replace(/^[^:]*:\s*/, "") : it.n;
          return { g: it.g === "p" ? "g" : it.g, n: it.n, u: it.u, t: norm(title), k: norm(it.k || ""), l: it.l ? norm(it.l) : "" };
        });
      })
      .catch(function (e) { idxPromise = null; throw e; });
    return idxPromise;
  }
  function norm(s) {
    s = String(s || "").toLowerCase();
    try { s = s.normalize("NFD").replace(/[̀-ͯ]/g, ""); } catch (e) {}
    return " " + s.replace(/[^a-z0-9؀-ۿऀ-ॿ]+/g, " ").replace(/\s+/g, " ").trim() + " ";
  }
  function searchIndex(items, v) {
    var nq = norm(v), words = nq.trim().split(" ").filter(Boolean), nm = /(\d+)\.(\d+)/.exec(v), num = nm ? " " + nm[1] + " " + nm[2] + " " : "";
    if (!words.length) return [];
    var hits = [];
    items.forEach(function (it, i) {
      var all = it.t + it.k, score = 0, own = 0;
      for (var w = 0; w < words.length; w++) {
        var inOwn = all.indexOf(words[w]) >= 0;
        if (!inOwn && !(it.l && it.l.indexOf(words[w]) >= 0)) return;
        if (inOwn) own++;
        if (it.t.indexOf(words[w]) >= 0) score += 2; if (it.t.indexOf(" " + words[w] + " ") >= 0) score += 1;
      }
      if (!own) return;
      if (it.l) { for (var x = 0; x < words.length; x++) if (it.l.indexOf(words[x]) >= 0) score += 3; }
      if (num && it.t.indexOf(num) === 0) score += 10; /* "5.1" puts clause 5.1 first */
      if (it.t.indexOf(nq) >= 0) score += 6; else if (all.indexOf(nq) >= 0) score += 3;
      hits.push({ it: it, s: score, i: i });
    });
    hits.sort(function (a, b) { return b.s - a.s || a.i - b.i; });
    return hits.map(function (h) { return h.it; });
  }
  function players(v) {
    return window.IHCC.timedFetch(API, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify({ p_q: v }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d || !Array.isArray(d.results)) throw new Error("bad");
        if (d.limited) return { limited: true, list: [], total: 0 };
        if (d.short) return { list: [], total: 0 };
        return { list: d.results, total: d.total || d.results.length };
      });
  }
  function el(tag, text, cls) { return window.IHCC.el(tag, text, cls); }
  function headingLevel() {
    var sec = form.closest("section"), h = sec && sec.querySelector("h1, h2, h3, h4");
    var n = h ? parseInt(h.tagName.slice(1), 10) : 2; return "h" + Math.min(6, n + 1);
  }
  function playerItem(p) {
    var li = el("li");
    li.appendChild(el("span", p.display_name, "sn"));
    li.appendChild(el("span", ". Real name: " + (p.real_name || "not given") + ". Board: ", "sm"));
    /* round 4: the link opens the board page at this player's line in the squad */
    var a = el("a", p.board); a.href = "/board?board=" + encodeURIComponent(p.code) + "&player=" + encodeURIComponent(p.display_name || "") + "&pos=" + encodeURIComponent(p.position || ""); li.appendChild(a);
    li.appendChild(el("span", ". Place in the squad: " + p.position + ".", "sm"));
    return li;
  }
  function count(n, one, many) { return n + " " + (n === 1 ? one : many); }
  function joinAnd(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
  function render(v, found, notes) {
    out.textContent = "";
    var hl = headingLevel(), parts = [];
    GROUPS.forEach(function (g) {
      var f = found[g[0]]; if (!f || !f.total) return;
      parts.push(count(f.total, g[2], g[3]));
      var h = el(hl, g[1] + " (" + f.total + ")"); out.appendChild(h);
      var ul = el("ul", null, g[0] === "p" ? "sres" : null);
      f.list.slice(0, MAX).forEach(function (it) {
        if (g[0] === "p") { ul.appendChild(playerItem(it)); return; }
        var li = el("li"), a = el("a", it.n); a.href = it.u; li.appendChild(a); ul.appendChild(li);
      });
      out.appendChild(ul);
      if (f.total > Math.min(MAX, f.list.length)) out.appendChild(el("p", "Showing the first " + Math.min(MAX, f.list.length) + " of " + f.total + ". Type more words to narrow it down.", "field-hint"));
    });
    var msg = parts.length ? "Found " + joinAnd(parts) + " for " + v + ". The results are below, under headings." : "Nothing found for " + v + ". Try other words, or check the spelling.";
    if (notes.length) msg += " " + notes.join(" ");
    stat.textContent = msg;
  }
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var v = q.value.replace(/^\s+|\s+$/g, "");
    if (v.length < 3) { out.textContent = ""; stat.textContent = "Please type at least 3 letters."; q.focus(); return; }
    if (busy) return;
    busy = true; out.textContent = ""; stat.textContent = "Searching.";
    var found = {}, notes = [];
    var a = players(v).then(function (r) {
      if (r.limited) notes.push("Too many player searches. Please try again in a minute.");
      found.p = { list: r.list, total: r.total };
    }, function () { notes.push("The player search is not available right now. Please try again in a moment."); });
    var b = index().then(function (items) {
      var hits = searchIndex(items, v);
      GROUPS.forEach(function (g) { if (g[0] === "p") return; var l = hits.filter(function (h) { return h.g === g[0]; }); found[g[0]] = { list: l, total: l.length }; });
    }, function () { notes.push("Rules, questions, news and pages could not be searched right now. Please try again in a moment."); });
    Promise.all([a, b]).then(function () { render(v, found, notes); }).then(function () { setTimeout(function () { busy = false; }, 800); });
  });
})();
