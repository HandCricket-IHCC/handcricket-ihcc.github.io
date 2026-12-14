/* Feedback sounds (14 Dec 2026). Very short sounds of the website itself that tell a person, without looking, that a
   thing happened. They never replace the written message: the screen reader still reads it, the sound comes with it.
   The 13 files are in audio/sfx/ and were made by tools/sfx/make_sounds.py (original, no licence needed).
   Which sound plays when:
     tap       a button is pressed (a menu or a form button)
     success   a status message appears after the person did something (saved, sent, done)
     error     a status message with the "err" class appears
     vote      a message that says the vote is recorded
     playing10 the Playing 10 tool says "Playing 10 is ready"
     copy      a Copy button worked, or a message says copied; also a Download button
     loaded    the print sheet opens, or a list says how many are shown
     bat       "Make this my board" / "Remove as my board" (the cricket sound)
     signin    a fresh sign-in on a page without the welcome audio; signout: Sign out
     warn      a warning dialog (class "bad") opens
     notify    "(3 new)" appears on the board Management link
     win       a series is approved
   Rules: nothing plays before the person has touched the page (the browser would block it anyway, and a page that
   opens must stay quiet); a sound that fired a moment ago is not repeated; a new sound cuts the old one; while the
   welcome audio speaks all sounds wait (IHCCSound.hold / release). There is no on/off switch (Moosa's decision, 14 Dec).
   Add a sound: put the mp3 in audio/sfx/, add its name to FILES, call IHCCSound.play("name") or add a rule below. */
(function () {
  "use strict";
  var BASE = "/audio/sfx/";
  var FILES = ["tap", "success", "error", "vote", "playing10", "copy", "loaded", "bat", "signin", "signout", "warn", "notify", "win"];
  var VOLUME = 0.85;
  var audios = {}, loadedAll = false, touched = 0, heldUntil = 0, last = { name: "", at: 0 }, current = null;
  var seen = {}; /* text already answered with a sound, so the same message does not ring twice */

  function now() { return Date.now(); }
  function load() {
    if (loadedAll) return; loadedAll = true;
    FILES.forEach(function (n) { try { var a = new Audio(BASE + n + ".mp3"); a.preload = "auto"; a.volume = VOLUME; audios[n] = a; } catch (e) { /* no audio here */ } });
  }
  function onTouch() { touched = now(); load(); }
  ["pointerdown", "touchstart", "keydown", "click"].forEach(function (e) { document.addEventListener(e, onTouch, true); });

  function play(name) {
    if (!audios[name] || now() < heldUntil) return;
    if (name !== "tap" && last.name === name && now() - last.at < 700) return;
    if (name === "tap" && now() - last.at < 150) return;
    if (current && current !== audios[name]) { try { current.pause(); current.currentTime = 0; } catch (e) { /* ignore */ } }
    var a = audios[name]; current = a; last = { name: name, at: now() };
    try { a.currentTime = 0; var p = a.play(); if (p && typeof p.catch === "function") p.catch(function () { /* blocked: stay quiet */ }); } catch (e) { /* ignore */ }
  }
  function recent(ms) { return touched && now() - touched < (ms || 6000); }

  /* ---- buttons: the small tap ---- */
  document.addEventListener("click", function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest("button, [role=button], .btn") : null;
    if (!t || t.disabled || t.hasAttribute("data-nosound")) return;
    if (t.id === "myBoardBtn") { play("bat"); return; }
    if (/^\s*(download|copy)/i.test(t.textContent || "") || /^(dlBtn|copyBtn)$/.test(t.id || "")) { return; } /* its own sound comes when it works */
    play("tap");
  }, true);

  /* ---- copying and downloading ---- */
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      var w = navigator.clipboard.writeText.bind(navigator.clipboard);
      navigator.clipboard.writeText = function (x) { var r = w(x); if (r && r.then) r.then(function () { play("copy"); }, function () { /* the page's own fallback follows */ }); return r; };
    }
  } catch (e) { /* read-only clipboard object */ }
  document.addEventListener("click", function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest("button, a") : null;
    if (t && (/^\s*download/i.test(t.textContent || "") || t.hasAttribute("download") || t.id === "dlBtn")) { setTimeout(function () { play("copy"); }, 60); }
  }, true);

  /* ---- print sheet ---- */
  try { var pr = window.print; if (typeof pr === "function") { window.print = function () { play("loaded"); return pr.apply(window, arguments); }; } } catch (e) { /* ignore */ }

  /* ---- sign-in and sign-out (the welcome audio pages keep their own voice) ---- */
  var NOTE = "ihcc_sound_signin";
  function wireAuth() {
    var c; try { c = window.IHCC && window.IHCC.sb && window.IHCC.sb(); } catch (e) { c = null; }
    if (!c || !c.auth || c.auth.__soundWrapped) return;
    c.auth.__soundWrapped = true;
    var si = c.auth.signInWithOAuth, so = c.auth.signOut;
    c.auth.signInWithOAuth = function () { try { localStorage.setItem(NOTE, String(now())); } catch (e) { /* ignore */ } return si.apply(this, arguments); };
    c.auth.signOut = function () { play("signout"); return so.apply(this, arguments); };
    c.auth.onAuthStateChange(function (evt) {
      if (evt !== "SIGNED_IN") return;
      var v = 0; try { v = parseInt(localStorage.getItem(NOTE) || "0", 10); localStorage.removeItem(NOTE); } catch (e) { v = 0; }
      if (v && now() - v < 15 * 60 * 1000 && !window.IHCCWelcome) { setTimeout(function () { touched = touched || now(); play("signin"); }, 400); }
    });
  }
  /* a sign-in coming back from Google has had no touch on this page yet: the browser may refuse; then it stays quiet */

  /* ---- messages: success, error, vote, copied, Playing 10, new, approved ---- */
  var STATUS = ".msg, .msgbox, .ihcc-status, [role=status], [role=alert], .p10msg, .ihcc-dlg";
  var QUIET = /^\s*(loading|checking|please wait|sending|saving|opening|working|searching|signing|connecting|try again)/i;
  function visible(el) { return !!(el && !el.hidden && (el.offsetWidth || el.offsetHeight || el.getClientRects().length)); }
  function judge(el) {
    if (!visible(el)) return;
    if (el.classList && el.classList.contains("ihcc-dlg")) { if (el.classList.contains("bad") && recent(8000) && !seen["dlg"]) { seen["dlg"] = now(); play("warn"); setTimeout(function () { delete seen["dlg"]; }, 1500); } return; }
    var txt = String(el.textContent || "").replace(/\s+/g, " ").trim();
    if (!txt || txt.length > 400) return;
    var key = (el.id || el.className || el.tagName) + "|" + txt;
    if (seen[key] && now() - seen[key] < 4000) return;
    seen[key] = now();
    if (/Playing 10 is ready/i.test(txt)) { if (recent(12000)) play("playing10"); return; }
    if (/\(\d+ new\)/i.test(txt) && recent(12000)) { play("notify"); return; }
    var isErr = el.classList && (el.classList.contains("err") || el.classList.contains("bad") || el.getAttribute("role") === "alert");
    if (isErr) { if (recent(10000)) play("error"); return; }
    if (!recent()) return;
    if (QUIET.test(txt)) return;
    if (/vote (is|was|has been) (recorded|counted|saved|cast)|votes? (are|were) (recorded|saved)/i.test(txt)) { play("vote"); return; }
    if (/\bcopied\b/i.test(txt)) { play("copy"); return; }
    if (/series.*\bapproved\b|\bapproved\b.*series/i.test(txt)) { play("win"); return; }
    if (/\b(shown|results? found)\b\.?$/i.test(txt) || /^\w[\w ]*: \d+ \w+ shown/i.test(txt)) { play("loaded"); return; }
    play("success");
  }
  function startObserver() {
    if (!window.MutationObserver) return;
    var queue = [], scheduled = false;
    function flush() { scheduled = false; var list = queue; queue = []; list.forEach(judge); }
    function add(node) {
      if (!node) return;
      var el = node.nodeType === 3 ? node.parentElement : node;
      if (!el || !el.closest) return;
      var s = el.closest(STATUS);
      if (!s && el.querySelector) { var inner = el.querySelectorAll ? el.querySelectorAll(STATUS) : []; for (var i = 0; i < inner.length && i < 6; i++) { if (queue.indexOf(inner[i]) < 0) queue.push(inner[i]); } }
      if (s && queue.indexOf(s) < 0) queue.push(s);
      if (queue.length && !scheduled) { scheduled = true; setTimeout(flush, 60); }
    }
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length && i < 60; i++) {
        var m = muts[i];
        if (m.type === "childList") { for (var j = 0; j < m.addedNodes.length && j < 8; j++) add(m.addedNodes[j]); add(m.target); }
        else if (m.type === "characterData") add(m.target);
        else if (m.type === "attributes") add(m.target);
      }
    }).observe(document.body || document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["hidden", "class"] });
  }

  function init() { wireAuth(); startObserver(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();

  window.IHCCSound = {
    play: play,
    hold: function (ms) { heldUntil = now() + (ms || 15000); if (current) { try { current.pause(); } catch (e) { /* ignore */ } } },
    release: function () { heldUntil = 0; }
  };
})();
