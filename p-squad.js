(function () {
  var API = window.IHCC.rpcUrl("public_board_progress");
  var KEY = window.IHCC.KEY;
  window.IHCC.timedFetch(API, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: "{}" }).then(function (r) { return r.json(); }).then(function (d) {
    if (!Array.isArray(d)) return;
    var total = 0; d.forEach(function (r) { total += r.count || 0; });
    document.getElementById("doneNum").textContent = d.length; document.getElementById("totNum").textContent = total;
    document.getElementById("progressSec").hidden = false;
  }).catch(function () {});
})();
