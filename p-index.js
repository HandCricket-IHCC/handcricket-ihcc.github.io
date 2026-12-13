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
      document.getElementById("doneN").textContent = done; document.getElementById("doneN").parentNode.hidden = false;
      document.getElementById("doneL").textContent = done === 1 ? "board has completed its squad list" : "boards have completed their squad list";
    }
    if (total > 0) {
      document.getElementById("playN").textContent = total; document.getElementById("playN").parentNode.hidden = false;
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

/* Match Centre: next Test, latest result and the top of the WTC table. Hidden until the data arrives; if it fails the page is unchanged. */
(function () {
  var sec = document.getElementById("mc"), grid = document.getElementById("mcgrid");
  if (!sec || !grid || !window.IHCC) return;
  var el = window.IHCC.el;
  function when(t) { try { return new Date(t).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }); } catch (e) { return ""; } }
  function card(title, cls) { var c = el("div", null, "mcc " + (cls || "")); c.appendChild(el("h3", title)); grid.appendChild(c); return c; }
  function show(j) {
    var ms = (j && j.matches) || [], tb = (j && j.table) || [];
    var up = ms.filter(function (m) { return !m.result; }).sort(function (a, b) { return new Date(a.ts) - new Date(b.ts); })[0];
    var done = ms.filter(function (m) { return !!m.result; }).sort(function (a, b) { return new Date(b.ts) - new Date(a.ts); })[0];
    if (!up && !done && !tb.length) return;
    if (up) { var c = card("Next Test"); c.appendChild(el("p", up.a_display + " v " + up.b_display, "mcl")); c.appendChild(el("p", when(up.ts), "mcm")); var a = el("a", "All upcoming Tests"); a.href = "wtc-upcoming"; c.appendChild(a); }
    if (done) { var d = card("Latest result"); var w = done.winner === done.a ? done.a_display : done.b_display;
      d.appendChild(el("p", done.a_display + " v " + done.b_display, "mcl"));
      d.appendChild(el("p", done.result === "win" || done.result === "walkover" ? w + " won" : done.result === "tie" ? "Tied" : "Drawn", "mcm"));
      var a2 = el("a", "All results"); a2.href = "wtc-results"; d.appendChild(a2); }
    var any = tb.some(function (r) { return r.played > 0; });
    if (tb.length && any) { var t = card("WTC top 6", "mcwide"), ol = el("ol", null, "mctop");
      tb.slice(0, 6).forEach(function (r) { var li = el("li"); var bb = window.IHCC.BOARDS.filter(function (b) { return b.code === r.code; })[0]; var f = window.IHCC.flag(bb ? bb.name : r.display); if (f) li.appendChild(f); li.appendChild(el("span", r.display, "mcn")); li.appendChild(el("b", r.points + " pts")); ol.appendChild(li); });
      t.appendChild(ol); var a3 = el("a", "Full points table"); a3.href = "wtc-table"; t.appendChild(a3); }
    sec.hidden = false;
  }
  window.IHCC.timedFetch(window.IHCC.rpcUrl("public_wtc"), { method: "POST", headers: { apikey: window.IHCC.KEY, "Content-Type": "application/json" }, body: "{}" })
    .then(function (r) { return r.json(); }).then(show).catch(function () {});
}());
