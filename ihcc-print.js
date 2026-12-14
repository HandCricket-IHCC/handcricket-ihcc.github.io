/* Print or save as PDF (14 Dec 2026, round 4). Used on the WTC points table, WTC results, the board page (squad) and
   the Constitution, Rule Book and Playing Regulations.
   IHCCPrint.button({ title: "...", scope: element }) gives a <p> with the button "Print or save as PDF". It opens the
   phone's own print sheet (window.print), where "Save as PDF" is one of the choices. Nothing is sent anywhere.
   The printed sheet (styles in chrome.css, @media print): the IHCC emblem and name on top, the title of the sheet,
   "Printed on 14 December 2026, 9:40 PM PKT" and the address of the page; page numbers and the site address at the
   bottom of every page; rows never split across two pages; plain black on white. Menus, buttons and the page hero are
   left out. scope (optional): only that part of the page is printed (the board page prints its squad only).
   The same sheet head is also used when someone prints with the browser's own menu. Nothing changes on screen. */
(function () {
  "use strict";
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var hidden = [];
  function printedOn() {
    var d = new Date(Date.now() + 5 * 3600000); /* Pakistan time is UTC+5 all year */
    var h = d.getUTCHours(), m = d.getUTCMinutes(), ap = h >= 12 ? "PM" : "AM"; h = h % 12; if (h === 0) h = 12;
    return "Printed on " + d.getUTCDate() + " " + MONTHS[d.getUTCMonth()] + " " + d.getUTCFullYear() + ", " + h + ":" + (m < 10 ? "0" : "") + m + " " + ap + " PKT";
  }
  function pageTitle() {
    var h1 = document.querySelector("main h1, header h1, h1");
    return (h1 && h1.textContent.replace(/\s+/g, " ").trim()) || document.title.replace(/\s*-\s*IHCC$/, "");
  }
  function head(title) {
    var main = document.getElementById("main") || document.body;
    var ph = document.getElementById("printHead");
    if (!ph) {
      ph = document.createElement("div"); ph.id = "printHead"; ph.className = "printhead"; ph.setAttribute("lang", "en"); ph.setAttribute("dir", "ltr");
      var em = document.querySelector(".sitebar .emblem, .emblem");
      if (em) { em = em.cloneNode(true); em.removeAttribute("id"); em.setAttribute("aria-hidden", "true"); em.setAttribute("class", "emblem ph-emblem"); ph.appendChild(em); }
      var t = document.createElement("div"); t.className = "ph-text";
      ["ph-org", "ph-title", "ph-when", "ph-url"].forEach(function (c) { var p = document.createElement("p"); p.className = c; t.appendChild(p); });
      t.firstChild.textContent = "International Hand Cricket Council (IHCC)";
      ph.appendChild(t);
      main.insertBefore(ph, main.firstChild);
    }
    ph.querySelector(".ph-title").textContent = title || pageTitle();
    ph.querySelector(".ph-when").textContent = printedOn() + ".";
    ph.querySelector(".ph-url").textContent = (location.host || "handcricket-ihcc.github.io") + location.pathname.replace(/\.html$/, "") + location.search;
  }
  /* print only one part: everything beside it, on the way up to main, is left out of the sheet */
  function scopeOn(el) {
    var main = document.getElementById("main"); if (!el || !main || !main.contains(el)) return;
    var n = el;
    while (n && n !== main) {
      var p = n.parentNode; if (!p) break;
      Array.prototype.forEach.call(p.children, function (c) { if (c !== n && c.id !== "printHead" && !c.classList.contains("pr-hide")) { c.classList.add("pr-hide"); hidden.push(c); } });
      n = p;
    }
  }
  function scopeOff() { hidden.forEach(function (c) { c.classList.remove("pr-hide"); }); hidden = []; }
  var prepared = false, undoT = null;
  function prepare(o) {
    var title = o && o.title ? (typeof o.title === "function" ? o.title() : o.title) : null;
    head(title);
    scopeOff();
    if (o && o.scope) scopeOn(typeof o.scope === "function" ? o.scope() : o.scope);
  }
  function undo() { prepared = false; clearTimeout(undoT); scopeOff(); }
  /* printing from the browser's own menu: the whole page, with the same sheet head */
  window.addEventListener("beforeprint", function () { if (!prepared) prepare(null); });
  window.addEventListener("afterprint", undo);

  function button(o) {
    o = o || {};
    var p = document.createElement("p"); p.className = "printbar noprint";
    var b = document.createElement("button"); b.type = "button"; b.className = "printbtn"; b.textContent = o.label || "Print or save as PDF";
    b.setAttribute("lang", "en"); /* the words are English, also on the translated pages */
    var ic = document.createElement("span"); ic.className = "ic"; ic.setAttribute("data-ic", "printer"); ic.setAttribute("aria-hidden", "true"); b.insertBefore(ic, b.firstChild);
    if (o.describe) b.setAttribute("aria-label", "Print or save as PDF: " + o.describe);
    b.addEventListener("click", function () {
      if (typeof window.print !== "function") return;
      /* the sheet is made ready here, before the print sheet reads the page (some phones fire no beforeprint) */
      prepare(o); prepared = true; clearTimeout(undoT); undoT = setTimeout(undo, 60000);
      try { window.print(); } catch (e) { undo(); }
    });
    p.appendChild(b);
    return p;
  }
  window.IHCCPrint = { button: button, head: head, printedOn: printedOn };
}());
