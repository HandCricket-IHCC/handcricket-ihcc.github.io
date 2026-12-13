(function () {
  var b = document.getElementById("menuBtn"), n = document.getElementById("siteNav");
  if (!b || !n) return;
  var groups = n.querySelectorAll(".navgroup");
  function setGroup(g, o) { var btn = g.querySelector(".groupbtn"); g.querySelector("ul").setAttribute("data-open", o ? "true" : "false"); btn.setAttribute("aria-expanded", o ? "true" : "false"); }
  function closeGroups(except) { for (var i = 0; i < groups.length; i++) if (groups[i] !== except) setGroup(groups[i], false); }
  function set(o) { n.setAttribute("data-open", o ? "true" : "false"); b.setAttribute("aria-expanded", o ? "true" : "false"); if (!o) closeGroups(null); }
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
  /* Theme switch in the footer: System, Light, Dark, High contrast. Remembered on this device only. */
  (function () {
    var foot = document.querySelector(".sitefoot .in"); if (!foot || document.getElementById("themeSel")) return;
    var p = document.createElement("p"); p.className = "themebar";
    var l = document.createElement("label"); l.htmlFor = "themeSel"; l.textContent = "Colour theme";
    var s = document.createElement("select"); s.id = "themeSel";
    [["", "System"], ["light", "Light"], ["dark", "Dark"], ["contrast", "High contrast"]].forEach(function (o) { var e = document.createElement("option"); e.value = o[0]; e.textContent = o[1]; s.appendChild(e); });
    var cur = ""; try { cur = localStorage.getItem("ihcc-theme") || ""; } catch (e) {}
    s.value = cur;
    s.addEventListener("change", function () {
      var v = s.value;
      if (v) document.documentElement.setAttribute("data-theme", v); else document.documentElement.removeAttribute("data-theme");
      try { if (v) localStorage.setItem("ihcc-theme", v); else localStorage.removeItem("ihcc-theme"); } catch (e) {}
    });
    p.appendChild(l); p.appendChild(document.createTextNode(" ")); p.appendChild(s); foot.appendChild(p);
  }());
})();
