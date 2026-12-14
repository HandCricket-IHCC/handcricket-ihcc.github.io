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
  /* Visible breadcrumbs, built from the page's own BreadcrumbList data (pages without it get none). */
  function crumbs() {
    var main = document.getElementById("main"); if (!main || document.querySelector("nav.crumbs")) return;
    var list = null, ss = document.querySelectorAll('script[type="application/ld+json"]');
    for (var i = 0; i < ss.length && !list; i++) { try { var j = JSON.parse(ss[i].textContent); var arr = Array.isArray(j) ? j : (j["@graph"] || [j]); arr.forEach(function (o) { if (o && o["@type"] === "BreadcrumbList") list = o.itemListElement; }); } catch (e) {} }
    if (!list || list.length < 2) return;
    var nav = document.createElement("nav"); nav.className = "crumbs"; nav.setAttribute("aria-label", "Breadcrumb");
    var ol = document.createElement("ol");
    list.forEach(function (it, k) {
      var li = document.createElement("li"), name = it.name || (it.item && it.item.name) || "", url = (typeof it.item === "string") ? it.item : (it.item && it.item["@id"]);
      if (k === list.length - 1 || !url) { li.textContent = name; li.setAttribute("aria-current", "page"); }
      else { var a = document.createElement("a"); a.href = url.replace(/^https?:\/\/[^\/]+/, "") || "/"; a.textContent = name; li.appendChild(a); }
      ol.appendChild(li);
    });
    nav.appendChild(ol); main.parentNode.insertBefore(nav, main);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", crumbs); else crumbs();
})();
/* Offline reading (14 Dec 2026). sw.js keeps a saved copy of the home page, Constitution, Rule Book,
   Playing Regulations (4 languages) and FAQ so they open without internet. Here the phone is asked to use
   sw.js, and when the page shown is a saved copy (sw.js adds <meta name="ihcc-offline">) a line at the top
   of the main content says so: "You are offline. This is the saved copy from 14 December 2026." (Pakistan time). */
(function () {
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function offlineLine() {
    var m = document.querySelector('meta[name="ihcc-offline"]'), main = document.querySelector("main");
    if (!m || !main || main.querySelector(".offline-line")) return;
    var t = Date.parse(m.getAttribute("content") || ""), txt = "You are offline. This is the saved copy";
    if (!isNaN(t)) { var d = new Date(t + 5 * 3600000); /* Pakistan time is UTC+5 all year */ txt += " from " + d.getUTCDate() + " " + MONTHS[d.getUTCMonth()] + " " + d.getUTCFullYear(); }
    var p = document.createElement("p"); p.className = "offline-line"; p.setAttribute("role", "status"); p.textContent = txt + ".";
    main.insertBefore(p, main.firstChild);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", offlineLine); else offlineLine();
  function register() {
    try { navigator.serviceWorker.register("/sw.js").catch(function () {}); } catch (e) {}
  }
  try {
    if (!("serviceWorker" in navigator)) return;
    if (document.readyState === "complete") register(); else window.addEventListener("load", register);
  } catch (e) {}
})();
