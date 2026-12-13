(function () {
  var API = window.IHCC.rpcUrl("public_player_search");
  var KEY = window.IHCC.KEY;
  var form = document.getElementById("sform"), q = document.getElementById("sq"), stat = document.getElementById("sstat"), list = document.getElementById("sres");
  if (!form) return;
  var busy = false;
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var v = q.value.replace(/^\s+|\s+$/g, "");
    list.textContent = "";
    if (v.length < 3) { stat.textContent = "Please type at least 3 letters."; q.focus(); return; }
    if (busy) return;
    busy = true; stat.textContent = "Searching.";
    window.IHCC.timedFetch(API, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify({ p_q: v }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d || !Array.isArray(d.results)) throw new Error("bad");
        if (d.short) { stat.textContent = "Please type at least 3 letters."; return; }
        if (!d.results.length) { stat.textContent = "No player found for " + v + "."; return; }
        stat.textContent = d.total + (d.total === 1 ? " player found." : " players found.") + (d.total > d.results.length ? " Showing the first " + d.results.length + ". Type more letters to narrow it down." : "");
        d.results.forEach(function (p) {
          list.appendChild(window.IHCC.rowItem({
            href: "board?board=" + encodeURIComponent(p.code),
            say: window.IHCC.sentence([p.display_name, "Real name " + (p.real_name || "not given"), "Board " + p.board, "Place in the squad " + p.position, "Opens the board page"]),
            cells: [["sn", p.display_name], ["sm", "Real name: " + (p.real_name || "not given")], ["sm", "Board: " + p.board], ["sm", "Squad place: " + p.position]]
          }));
        });
      })
      .catch(function () { stat.textContent = "The search is not available right now. Please try again in a moment."; })
      .then(function () { setTimeout(function () { busy = false; }, 800); });
  });
})();
