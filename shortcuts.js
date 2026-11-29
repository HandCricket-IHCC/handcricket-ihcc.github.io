/* Keyboard shortcuts: Alt + key (Windows and Linux). Uses the physical key, so it works with any keyboard language. */
(function () {
  if (/Mac|iPhone|iPad/.test(navigator.platform || "")) return;
  function shown(n) { return !!(n.offsetWidth || n.offsetHeight || n.getClientRects().length) && !n.disabled; }
  document.addEventListener("keydown", function (e) {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat) return;
    var m = /^Key([A-Z])$/.exec(e.code || ""); if (!m) return;
    if (document.querySelector("dialog[open], .ihcc-wrap")) return;
    var key = m[1] === "S" ? "B" : m[1]; /* Alt+S used to open Squad lists; the squads are on the board pages now */
    var list = document.querySelectorAll('[data-sk="' + key + '"]');
    for (var j = 0; j < list.length; j++) {
      if (list[j].tagName === "A" && list[j].href && list[j].closest(".navgroup") && !shown(list[j])) { e.preventDefault(); location.href = list[j].href; return; }
    }
    for (var i = 0; i < list.length; i++) {
      if (!shown(list[i])) continue;
      e.preventDefault();
      if (/^(SELECT|INPUT|TEXTAREA)$/.test(list[i].tagName) || list[i].hasAttribute("data-sk-focus")) list[i].focus(); else list[i].click();
      return;
    }
  }, true);
})();
