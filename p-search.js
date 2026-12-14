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
        /* 14 Dec 2026: the search allows about 20 searches a minute for each visitor */
        if (d.limited) { stat.textContent = "Too many searches. Please try again in a minute."; return; }
        if (!d.results.length) { stat.textContent = "No player found for " + v + "."; return; }
        stat.textContent = d.total + (d.total === 1 ? " player found." : " players found.") + (d.total > d.results.length ? " Showing the first " + d.results.length + ". Type more letters to narrow it down." : "");
        d.results.forEach(function (p) {
          var li = document.createElement("li");
          var n = document.createElement("span"); n.className = "sn"; n.textContent = p.display_name; li.appendChild(n);
          var m = document.createElement("span"); m.className = "sm"; m.textContent = ". Real name: " + (p.real_name || "not given") + ". Board: "; li.appendChild(m);
          var a = document.createElement("a"); a.href = "board?board=" + encodeURIComponent(p.code); a.textContent = p.board; li.appendChild(a);
          var pos = document.createElement("span"); pos.className = "sm"; pos.textContent = ". Place in the squad: " + p.position + "."; li.appendChild(pos);
          list.appendChild(li);
        });
      })
      .catch(function () { stat.textContent = "The search is not available right now. Please try again in a moment."; })
      .then(function () { setTimeout(function () { busy = false; }, 800); });
  });
})();
