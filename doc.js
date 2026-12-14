(function () {
  var main = document.getElementById("main");
  if (!main) return;
  /* Words shown by this script. English by default; a translated page loads doc-str.js first and names its language in data-lang. */
  var EN = {
    clause: "Clause", min2: "Please type at least 2 letters.", none: "Nothing found for {q}.", res1: "1 result.", resN: "{n} results.",
    more: " Showing the first {n}. Type more words to narrow it down.", badnum: "Please type a clause number like 8.19.",
    nonum: "There is no clause {num} in this document.", moved: "Moved to clause {num}.", copied: "Link to clause {num} copied.",
    copyfail: "Could not copy. The link is {link}", copy: "Copy link", copyaria: "Copy link to clause {num}",
    dock: "Page shortcuts", dockToc: "Contents", dockTop: "Top"
  };
  var D = (window.DOCSTR && window.DOCSTR[main.getAttribute("data-lang")]) || {};
  function T(k, v) {
    var t = D[k] != null ? D[k] : EN[k];
    if (v) for (var x in v) t = t.split("{" + x + "}").join(v[x]);
    return t;
  }
  var stat = document.getElementById("dstat");
  var list = document.getElementById("dres");
  function say(t) { stat.textContent = ""; setTimeout(function () { stat.textContent = t; }, 30); }
  function focusId(id) {
    var el = document.getElementById(id);
    if (!el) return false;
    el.setAttribute("tabindex", "-1");
    el.scrollIntoView();
    el.focus({ preventScroll: true });
    return true;
  }
  window.addEventListener("hashchange", function () {
    var id = decodeURIComponent(location.hash.replace(/^#/, ""));
    if (id) focusId(id);
  });
  /* Build the search index: each clause with its sub-items, and each heading */
  var items = [];
  var nodes = main.querySelectorAll("p.cl, p.sub, h2[id], h3[id]");
  var last = null;
  for (var i = 0; i < nodes.length; i++) {
    var n = nodes[i];
    if (n.id === "dbx" || n.id === "tocH" || n.id === "toolsH") continue;
    if (n.classList.contains("sub")) { if (last) last.text += " " + n.textContent; continue; }
    var label = n.classList.contains("cl") ? T("clause") + " " + n.querySelector(".num").textContent : n.textContent;
    last = { id: n.id, label: label, text: n.textContent };
    items.push(last);
  }
  function keyOf(num) { return (main.getAttribute("data-doc") === "r" ? "r-" : "c-") + num.replace(/\./g, "-"); }
  var sform = document.getElementById("dsearch");
  sform.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var q = document.getElementById("dq").value.trim().toLowerCase();
    list.textContent = "";
    if (q.length < 2) { say(T("min2")); return; }
    var words = q.split(/\s+/);
    var found = [];
    for (var i = 0; i < items.length; i++) {
      var t = items[i].text.toLowerCase(), ok = true;
      for (var w = 0; w < words.length; w++) if (t.indexOf(words[w]) < 0) { ok = false; break; }
      if (ok) found.push(items[i]);
    }
    if (!found.length) { say(T("none", { q: q })); return; }
    var shown = found.slice(0, 40);
    say((found.length === 1 ? T("res1") : T("resN", { n: found.length })) + (found.length > shown.length ? T("more", { n: shown.length }) : ""));
    shown.forEach(function (it) {
      var li = document.createElement("li");
      var a = document.createElement("a"); a.href = "#" + it.id; a.textContent = it.label; a.className = "sn"; li.appendChild(a);
      var pos = it.text.toLowerCase().indexOf(words[0]);
      var start = Math.max(0, pos - 50);
      var snip = it.text.slice(start, start + 170).replace(/\s+/g, " ");
      var sp = document.createElement("span"); sp.className = "sm"; sp.textContent = ". " + (start > 0 ? "..." : "") + snip + "..."; li.appendChild(sp);
      list.appendChild(li);
    });
  });
  /* Go to clause number */
  var jform = document.getElementById("djump");
  var dn = document.getElementById("dn");
  function target() {
    var v = dn.value.trim().toUpperCase().replace(/[^0-9A-Z.]/g, "");
    if (!/^\d+\.\d+[A-Z]?$/.test(v)) { say(T("badnum")); dn.focus(); return null; }
    var id = keyOf(v);
    if (!document.getElementById(id)) { say(T("nonum", { num: v })); dn.focus(); return null; }
    return id;
  }
  jform.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var id = target(); if (!id) return;
    history.pushState(null, "", "#" + id);
    focusId(id);
    say(T("moved", { num: dn.value.trim() }));
  });
  function copyText(t, done) {
    function fallback() {
      var ta = document.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta); done(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { done(true); }, fallback); else fallback();
  }
  function linkFor(id) { return location.origin + location.pathname + "#" + id; }
  document.getElementById("dcopy").addEventListener("click", function () {
    var id = target(); if (!id) return;
    copyText(linkFor(id), function (ok) { say(ok ? T("copied", { num: dn.value.trim() }) : T("copyfail", { link: linkFor(id) })); });
  });
  /* One Copy link button, placed on the clause the reader is on (the one in the address, or the last one clicked or focused). Not 250 buttons. */
  var cls = main.querySelectorAll("p.cl");
  var cpyBtn = document.createElement("button");
  cpyBtn.type = "button"; cpyBtn.className = "cpy";
  var cpyFor = null;
  function placeCopy(p) {
    if (!p || p === cpyFor) return;
    cpyFor = p; var num = p.querySelector(".num").textContent;
    cpyBtn.textContent = T("copy"); cpyBtn.setAttribute("aria-label", T("copyaria", { num: num }));
    p.appendChild(document.createTextNode(" ")); p.appendChild(cpyBtn);
  }
  cpyBtn.addEventListener("click", function () {
    var p = cpyFor; if (!p) return; var num = p.querySelector(".num").textContent;
    copyText(linkFor(p.id), function (ok) { say(ok ? T("copied", { num: num }) : T("copyfail", { link: linkFor(p.id) })); });
  });
  function fromHash() { var id = decodeURIComponent((location.hash || "").slice(1)); var e = id ? document.getElementById(id) : null; if (e && e.classList && e.classList.contains("cl")) placeCopy(e); }
  fromHash(); window.addEventListener("hashchange", fromHash);
  main.addEventListener("click", function (e) { var p = e.target.closest && e.target.closest("p.cl"); if (p) placeCopy(p); });
  main.addEventListener("focusin", function (e) { var p = e.target.closest && e.target.closest("p.cl"); if (p) placeCopy(p); });
  /* Contents closed by default (a long list of links before Chapter I otherwise) */
  (function () {
    var nav = document.querySelector("nav.doctoc"); if (!nav || nav.querySelector("details")) return;
    var h = document.getElementById("tocH"); if (!h) return;
    var det = document.createElement("details"), sum = document.createElement("summary"); sum.textContent = h.textContent;
    det.appendChild(sum);
    while (h.nextSibling) det.appendChild(h.nextSibling);
    h.hidden = true; nav.appendChild(det); nav.classList.add("closed");
    window.addEventListener("hashchange", function () { if (location.hash === "#tocH") det.open = true; });
    if (location.hash === "#tocH") det.open = true;
    window.IHCCOpenToc = function () { det.open = true; };
  }());
  /* Print or save as PDF (14 Dec 2026, round 4; ihcc-print.js): the whole document as the official IHCC sheet */
  (function () {
    var bx = main.querySelector("section.docbox"); if (!bx || !window.IHCCPrint || bx.querySelector(".printbar")) return;
    bx.appendChild(window.IHCCPrint.button({}));
  }());
  /* Floating shortcuts: Contents and Top, shown after the reader has scrolled down */
  var dock = document.createElement("nav");
  dock.className = "dock"; dock.setAttribute("aria-label", T("dock")); dock.hidden = true;
  function dbtn(label, fn) {
    var b = document.createElement("button"); b.type = "button"; b.textContent = label;
    b.addEventListener("click", fn); dock.appendChild(b);
  }
  dbtn(T("dockToc"), function () { if (window.IHCCOpenToc) window.IHCCOpenToc(); history.pushState(null, "", "#tocH"); var tn = document.querySelector("nav.doctoc summary"); if (tn) { tn.scrollIntoView(); tn.focus(); } else focusId("tocH"); });
  dbtn(T("dockTop"), function () {
    window.scrollTo(0, 0);
    main.setAttribute("tabindex", "-1");
    main.focus({ preventScroll: true });
  });
  document.body.appendChild(dock);
  var ticking = false;
  function showDock() { ticking = false; dock.hidden = window.scrollY < 900; }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(showDock); } }, { passive: true });
  showDock();
  if (location.hash.length > 1) focusId(decodeURIComponent(location.hash.slice(1)));
})();
