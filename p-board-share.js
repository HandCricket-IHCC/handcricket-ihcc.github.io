/* Board page: "Share this board" (14 Dec 2026). It shares only the board's WhatsApp share address
   (https://handcricket-ihcc.github.io/b/pakistan, made by tools/daily.py, which shows the board's name, flag and colour
   in the WhatsApp preview and then opens this page) and one line, for example "Pakistan Hand Cricket Board, IHCC".
   The button sits in the About section, under the board's description. Create Playing 10 stays at the top. */
(function () {
  "use strict";
  var line = document.getElementById("codeLine"), about = document.getElementById("about"), done = false;
  if (!line || !about) return;
  function go() {
    var m = /^([A-Za-z0-9]+)\s·\s/.exec(line.textContent || ""); if (!m || done) return;
    var code = m[1].toUpperCase(), slug = window.IHCC.boardSlug(code); if (!slug) return;
    done = true;
    var d = window.__boardData || {}, name = window.IHCC.codeDisplay(code) || d.board || code;
    var bar = window.IHCC.shareButton("Share this board", { title: name, text: name + ", IHCC", url: window.IHCC.SITE + "b/" + slug });
    var card = about.querySelector(".card"); if (card && card.nextSibling) about.insertBefore(bar, card.nextSibling); else about.appendChild(bar);
  }
  new MutationObserver(go).observe(line, { childList: true, characterData: true, subtree: true });
  go();
})();
