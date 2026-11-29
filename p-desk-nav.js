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
  var go = mk("button", "Show this section", "alt"); go.type = "button";
  var hint = mk("p", "Choose a section from the list, then press the button. Only that section is shown. Your choice is remembered for this visit.", "hint");
  wrap.appendChild(lab); wrap.appendChild(sel); wrap.appendChild(go); wrap.appendChild(hint);
  panel.insertBefore(wrap, panel.firstChild);
  function show(i, focus) {
    secs.forEach(function (s, k) { s.hidden = k !== i; });
    try { sessionStorage.setItem(key, String(i)); } catch (e) {}
    if (focus) { var h = secs[i].querySelector("h2"); h.tabIndex = -1; h.focus(); }
  }
  go.addEventListener("click", function () { show(parseInt(sel.value, 10), true); });
  var start = 0;
  try { var v = parseInt(sessionStorage.getItem(key), 10); if (v >= 0 && v < secs.length) start = v; } catch (e) {}
  sel.value = String(start); show(start, false);
  window.__deskNavBadge = function (h2id, text) {
    for (var i = 0; i < secs.length; i++) if (secs[i].querySelector("h2").id === h2id) sel.options[i].textContent = names[i] + (text ? " (" + text + ")" : "");
  };
})();
