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
    /* round 3: a small Lucide icon before each label (decoration, hidden from screen readers) */
    function ic(name) { var i = document.createElement("span"); i.className = "ic"; i.setAttribute("data-ic", name); i.setAttribute("aria-hidden", "true"); return i; }
    var l = document.createElement("label"); l.htmlFor = "themeSel"; l.textContent = "Colour theme"; l.insertBefore(ic("sun-moon"), l.firstChild);
    var s = document.createElement("select"); s.id = "themeSel";
    [["", "System"], ["light", "Light"], ["dark", "Dark"], ["contrast", "High contrast"]].forEach(function (o) { var e = document.createElement("option"); e.value = o[0]; e.textContent = o[1]; s.appendChild(e); });
    var cur = ""; try { cur = localStorage.getItem("ihcc-theme") || ""; } catch (e) {}
    s.value = cur;
    s.addEventListener("change", function () {
      var v = s.value;
      if (v) document.documentElement.setAttribute("data-theme", v); else document.documentElement.removeAttribute("data-theme");
      try { if (v) localStorage.setItem("ihcc-theme", v); else localStorage.removeItem("ihcc-theme"); } catch (e) {}
    });
    p.appendChild(l); p.appendChild(document.createTextNode(" ")); p.appendChild(s);
    /* Text size switch (14 Dec 2026), next to Colour theme: Normal, Large, Extra large. The whole site grows with it
       (every text size is in rem, see tokens.css), the page does not scroll sideways, and the choice is remembered on
       this device. After a change the status line says it, for example "Text size: Large." */
    var l2 = document.createElement("label"); l2.htmlFor = "textSel"; l2.textContent = "Text size"; l2.insertBefore(ic("type"), l2.firstChild);
    var s2 = document.createElement("select"); s2.id = "textSel";
    var NAMES = { "": "Normal", large: "Large", xlarge: "Extra large" };
    [["", "Normal"], ["large", "Large"], ["xlarge", "Extra large"]].forEach(function (o) { var e = document.createElement("option"); e.value = o[0]; e.textContent = o[1]; s2.appendChild(e); });
    var curT = ""; try { curT = localStorage.getItem("ihcc-text") || ""; } catch (e) {}
    s2.value = NAMES.hasOwnProperty(curT) ? curT : "";
    var st = document.createElement("span"); st.className = "offscreen"; st.setAttribute("role", "status"); st.setAttribute("aria-live", "polite");
    s2.addEventListener("change", function () {
      var v = s2.value;
      if (v) document.documentElement.setAttribute("data-text", v); else document.documentElement.removeAttribute("data-text");
      try { if (v) localStorage.setItem("ihcc-text", v); else localStorage.removeItem("ihcc-text"); } catch (e) {}
      st.textContent = ""; setTimeout(function () { st.textContent = "Text size: " + NAMES[v] + "."; }, 50);
    });
    var sep = document.createElement("span"); sep.className = "tsep";
    p.appendChild(sep); p.appendChild(l2); p.appendChild(document.createTextNode(" ")); p.appendChild(s2); p.appendChild(st);
    foot.appendChild(p);
  }());
  /* "Report a problem on this page" (14 Dec 2026, round 4), in the footer's Contact part, under "Write to us". It opens
     the phone's own email app with a new email to IHCC: the subject "Problem on: <page title>" and, in the text, the page
     address, the browser and "What went wrong:". Nothing is sent by itself; the person writes and sends it. */
  (function () {
    var mail = document.querySelector('.sitefoot a[href^="mailto:handcricket.ihcc@gmail.com"]'), p0 = mail && mail.closest("p");
    if (!p0 || document.getElementById("reportPage")) return;
    function browser() {
      var u = navigator.userAgent || "", b = /SamsungBrowser/.test(u) ? "Samsung Internet" : /Edg\//.test(u) ? "Microsoft Edge" : /OPR\/|Opera/.test(u) ? "Opera" : /Firefox\//.test(u) ? "Firefox" : /Chrome\//.test(u) ? "Chrome" : /Safari\//.test(u) ? "Safari" : "Other browser";
      var os = /Android/.test(u) ? "Android" : /iPhone|iPad|iPod/.test(u) ? "iPhone or iPad" : /Windows/.test(u) ? "Windows" : /Mac OS X/.test(u) ? "Mac" : /Linux/.test(u) ? "Linux" : "";
      return b + (os ? " on " + os : "");
    }
    var p = document.createElement("p"), a = document.createElement("a");
    a.id = "reportPage"; a.textContent = "Report a problem on this page";
    function fill() {
      var t = (document.title || "").replace(/\s+/g, " ").trim();
      a.href = "mailto:handcricket.ihcc@gmail.com?subject=" + encodeURIComponent("Problem on: " + t) + "&body=" + encodeURIComponent("Page address: " + location.href + "\nBrowser: " + browser() + "\n\nWhat went wrong:\n\n");
    }
    fill(); a.addEventListener("focus", fill); a.addEventListener("pointerdown", fill); a.addEventListener("click", fill);
    p.appendChild(a); p0.parentNode.insertBefore(p, p0.nextSibling);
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

/* Sticky site bar (14 Dec 2026, round 3; styles in chrome.css). After the first screen the bar gets the class
   bar-scrolled (thinner, glass). --barh holds its height, so scroll-padding keeps focused elements below it. If the bar
   is taller than a quarter of the screen (very large text on a small phone) it does not stick (bar-nostick). The two
   scroll points (80 and 24 pixels) are apart on purpose, so the bar never flickers between thick and thin. */
(function () {
  var bar = document.querySelector(".sitebar"), root = document.documentElement; if (!bar) return;
  var thin = false;
  function measure() {
    var h = bar.offsetHeight, stick = h <= window.innerHeight * 0.25 || root.classList.contains("bar-scrolled") && h <= window.innerHeight * 0.3;
    if (bar.querySelector('.sitenav[data-open="true"]')) stick = !root.classList.contains("bar-nostick"); /* the open menu scrolls inside the bar */
    root.classList.toggle("bar-nostick", !stick);
    root.style.setProperty("--barh", (stick ? h : 0) + "px");
  }
  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    if (!thin && y > 80) { thin = true; root.classList.add("bar-scrolled"); }
    else if (thin && y < 24) { thin = false; root.classList.remove("bar-scrolled"); }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", measure);
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(measure).observe(bar);
  onScroll(); measure();
})();
