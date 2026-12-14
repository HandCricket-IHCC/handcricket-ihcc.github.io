(function () {
  "use strict";
  var el = window.IHCC.el, sec = document.getElementById("wtcPos"), box = document.getElementById("wtcPosBox"), line = document.getElementById("codeLine");
  if (!sec || !box || !line) return;
  var API = window.IHCC.rpcUrl("public_wtc"), KEY = window.IHCC.KEY, done = false;
  function link(text, href) { var a = el("a", text); a.href = href; return a; }
  function show(j, code) {
    var me = (j.table || []).filter(function (r) { return String(r.code).toUpperCase() === code; })[0];
    box.textContent = "";
    if (!me) { box.appendChild(el("p", "This board is not in the current World Test Championship cycle. A board that joins during a cycle plays from the next cycle.")); }
    else {
      var any = (j.table || []).some(function (r) { return r.played > 0; });
      /* round 4: when the table last changed (the newest result entered, any board) */
      box.appendChild(el("p", window.IHCC.wtcLastUpdated(j), "lastupd"));
      box.appendChild(el("p", "Group " + me.grp + ". " + (any ? "Rank " + me.rank + (me.shared ? " (shared)" : "") + " of 12. " : "No Test has been played yet. ") + me.points + " points from " + me.played + " Tests: won " + me.won + ", lost " + me.lost + ", drawn " + me.drawn + ", tied " + me.tied + "."));
      /* round 4: this board's next Test, last result and form of the last 5 Tests, in full words, and its own lists */
      var wb = window.IHCC.wtcBoard(j, code);
      [wb.live, wb.next, wb.last, wb.form].forEach(function (t) { if (t) box.appendChild(el("p", t)); });
      var slug0 = window.IHCC.boardSlug(code), nm = window.IHCC.wtcShort(code);
      if (slug0) {
        var am = el("p"); am.appendChild(document.createTextNode("All matches of " + nm + ": "));
        am.appendChild(link("Fixtures of " + nm, "wtc-upcoming?board=" + slug0)); am.appendChild(document.createTextNode(". "));
        am.appendChild(link("Results of " + nm, "wtc-results?board=" + slug0)); am.appendChild(document.createTextNode("."));
        box.appendChild(am);
      }
    }
    var p = el("p"); p.appendChild(link("Open the World Test Championship", "wtc")); p.appendChild(document.createTextNode(". ")); p.appendChild(link("Points table", "wtc-table")); p.appendChild(document.createTextNode(". ")); p.appendChild(link("Upcoming matches", "wtc-upcoming")); p.appendChild(document.createTextNode("."));
    box.appendChild(p);
    /* 14 Dec 2026: this board's matches as a calendar the phone can subscribe to (calendar/<board>.ics) */
    var slug = window.IHCC.boardSlug(code);
    if (me && slug && window.IHCCCal) box.appendChild(window.IHCCCal.block("This board's matches in your calendar", "h3", slug, "every World Test Championship match of " + (me.display || "this board")));
    sec.hidden = false;
  }
  function go() {
    var m = /^([A-Za-z0-9]+)\s·\s/.exec(line.textContent || ""); if (!m || done) return; done = true;
    var code = m[1].toUpperCase();
    window.IHCCLoad.rpc(API, KEY, {})().then(function (j) { if (j && Array.isArray(j.table)) show(j, code); }, function () {});
  }
  new MutationObserver(go).observe(line, { childList: true, characterData: true, subtree: true });
  go();
})();
