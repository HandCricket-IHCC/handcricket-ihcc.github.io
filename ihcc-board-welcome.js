/* Board page welcome (14 Dec 2026). When a visitor opens a board page, Zoya (Nimra voice) says a short welcome with the board's name.
   Files: audio/board/<short web name>.mp3 (12 boards; Germany is not active and has none). The short web name comes from IHCC.boardSlug(code).
   Behaviour: it starts about 2.5 seconds after the board has loaded, so that the screen reader has finished saying the page title.
   It plays by itself once per board in a browser session; the button "Play the board welcome" plays it again at any time.
   If the phone does not allow sound yet, the first touch or key press on the page starts it. While it plays, the feedback sounds wait. */
(function () {
  "use strict";
  var started = false, audio = null, playing = false;
  var FILES = { afghanistan: 1, australia: 1, bangladesh: 1, england: 1, india: 1, nepal: 1, "new-zealand": 1, pakistan: 1, "south-africa": 1, "sri-lanka": 1, uae: 1, usa: 1 };
  function hold() { try { if (window.IHCCSound) window.IHCCSound.hold(30000); } catch (e) { /* ignore */ } }
  function release() { try { if (window.IHCCSound) window.IHCCSound.release(); } catch (e) { /* ignore */ } }
  function seen(slug, v) { try { if (v) sessionStorage.setItem("ihcc_bw_" + slug, "1"); else return sessionStorage.getItem("ihcc_bw_" + slug) === "1"; } catch (e) { /* ignore */ } return false; }

  function play(slug, why) {
    if (playing) return Promise.resolve(true);
    audio = new Audio("audio/board/" + slug + ".mp3"); audio.preload = "auto";
    hold(); playing = true;
    audio.addEventListener("ended", function () { playing = false; release(); });
    audio.addEventListener("error", function () { playing = false; release(); });
    var p;
    try { p = audio.play(); } catch (e) { playing = false; release(); return Promise.resolve(false); }
    return Promise.resolve(p).then(function () {
      seen(slug, true);
      try { if (window.IHCCVisit) window.IHCCVisit.event("audio", "board welcome " + slug + " " + why); } catch (e) { /* ignore */ }
      return true;
    }, function () { playing = false; release(); return false; });
  }

  function addButton(slug) {
    var anchor = document.getElementById("codeLine"); if (!anchor || document.getElementById("bwBtn")) return;
    var b = document.createElement("button"); b.type = "button"; b.id = "bwBtn"; b.className = "secondary"; b.textContent = "Play the board welcome";
    b.addEventListener("click", function () {
      if (playing && audio) { try { audio.pause(); } catch (e) { /* ignore */ } playing = false; release(); b.textContent = "Play the board welcome"; return; }
      b.textContent = "Stop the board welcome";
      play(slug, "button").then(function () { if (audio) audio.addEventListener("ended", function () { b.textContent = "Play the board welcome"; }); });
    });
    anchor.insertAdjacentElement("afterend", b);
  }

  window.IHCCBoardWelcome = {
    start: function (code) {
      if (started) return; started = true;
      var slug = window.IHCC && window.IHCC.boardSlug ? window.IHCC.boardSlug(code) : "";
      if (!slug || !FILES[slug]) return;
      addButton(slug);
      if (seen(slug)) return;
      setTimeout(function () {
        function go() {
          if (document.visibilityState !== "visible") { document.addEventListener("visibilitychange", function once() { if (document.visibilityState === "visible") { document.removeEventListener("visibilitychange", once); go(); } }); return; }
          play(slug, "auto").then(function (ok) {
            if (ok) return;
            function first() { document.removeEventListener("pointerdown", first, true); document.removeEventListener("keydown", first, true); if (!seen(slug)) play(slug, "first touch"); }
            document.addEventListener("pointerdown", first, true); document.addEventListener("keydown", first, true);
          });
        }
        go();
      }, 2500);
    }
  };
})();
