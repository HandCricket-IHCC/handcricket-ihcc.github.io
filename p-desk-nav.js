(function () {
  "use strict";
  var panel = document.getElementById("panel");
  if (!panel) return;
  var secs = [].filter.call(panel.children, function (c) { return c.tagName === "SECTION" && c.querySelector("h2"); });
  if (secs.length < 2) return;
  var key = "deskNav:" + location.pathname, names = [], sel = document.createElement("select");
  function mk(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  secs.forEach(function (s, i) {
    var t = s.querySelector("h2").textContent; names.push(t);
    var o = mk("option", t); o.value = String(i); sel.appendChild(o);
  });
  sel.id = "deskNavSel";
  var wrap = mk("div", null, "fieldrow"), lab = mk("label", "What do you want to do?");
  lab.setAttribute("for", "deskNavSel");
  var note = mk("p", "", "hint"); note.setAttribute("role", "status");
  var hint = mk("p", "Choose a section from the list and it opens at once, just below. Only that section is shown. Your choice is remembered for this visit.", "hint");
  wrap.appendChild(lab); wrap.appendChild(sel); wrap.appendChild(hint); wrap.appendChild(note);
  panel.insertBefore(wrap, panel.firstChild);
  function show(i, focus) {
    secs.forEach(function (s, k) { s.hidden = k !== i; });
    try { sessionStorage.setItem(key, String(i)); } catch (e) {}
    if (focus) { var h = secs[i].querySelector("h2"); h.tabIndex = -1; h.focus(); }
  }
  /* the section opens as soon as it is chosen; focus stays on the list so arrow keys keep working, the next swipe lands on the opened section */
  sel.addEventListener("change", function () {
    var i = parseInt(sel.value, 10); show(i, false);
    note.textContent = ""; setTimeout(function () { note.textContent = names[i] + " section shown."; }, 80);
  });
  var start = 0;
  try { var v = parseInt(sessionStorage.getItem(key), 10); if (v >= 0 && v < secs.length) start = v; } catch (e) {}
  sel.value = String(start); show(start, false);
  window.__deskNavBadge = function (h2id, text) {
    for (var i = 0; i < secs.length; i++) if (secs[i].querySelector("h2").id === h2id) sel.options[i].textContent = names[i] + (text ? " (" + text + ")" : "");
  };
})();
