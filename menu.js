(function () {
  var b = document.getElementById("menuBtn"), n = document.getElementById("siteNav");
  if (!b || !n) return;
  var groups = n.querySelectorAll(".navgroup");
  function setGroup(g, o) { var btn = g.querySelector(".groupbtn"); g.querySelector("ul").setAttribute("data-open", o ? "true" : "false"); btn.setAttribute("aria-expanded", o ? "true" : "false"); }
  function closeGroups(except) { for (var i = 0; i < groups.length; i++) if (groups[i] !== except) setGroup(groups[i], false); }
  function set(o) { n.setAttribute("data-open", o ? "true" : "false"); b.setAttribute("aria-expanded", o ? "true" : "false"); b.textContent = o ? "Close menu" : "Menu"; if (!o) closeGroups(null); }
  b.addEventListener("click", function () { set(n.getAttribute("data-open") !== "true"); });
  Array.prototype.forEach.call(groups, function (g) {
    var btn = g.querySelector(".groupbtn");
    btn.addEventListener("click", function () { var open = btn.getAttribute("aria-expanded") !== "true"; closeGroups(g); setGroup(g, open); });
    g.addEventListener("focusout", function (e) { if (!e.relatedTarget || !g.contains(e.relatedTarget)) setGroup(g, false); });
    if (btn.getAttribute("data-current") === "true" && window.matchMedia && window.matchMedia("(max-width: 800px)").matches) setGroup(g, true);
  });
  document.addEventListener("click", function (e) { if (!n.contains(e.target)) closeGroups(null); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    for (var i = 0; i < groups.length; i++) {
      var btn = groups[i].querySelector(".groupbtn");
      if (btn.getAttribute("aria-expanded") === "true") { setGroup(groups[i], false); btn.focus(); return; }
    }
    if (n.getAttribute("data-open") === "true") { set(false); b.focus(); }
  });
})();
