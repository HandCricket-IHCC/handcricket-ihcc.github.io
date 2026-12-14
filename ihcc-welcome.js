/* Welcome audio (14 Dec 2026). Zoya greets an office holder by voice, every time the person signs in with Google.
   WHO: the 6 Core Committee officers (Chairman, Deputy Chairman, General Secretary, CEO, CFO, Women's Director) on
   core-signin and on their desks, and the Team Director, Deputy Director and Media Manager of a board on board-manage.
   WHAT PLAYS: three clips, one after the other: (1) intro by PAKISTAN time (all office holders are in Pakistan or India, so
   one clock for everyone): morning 5:00 to 11:59, afternoon 12:00 to 16:59, evening from 17:00; (2) the line of the office; (3) the closing line. 13 clips in audio/welcome/:
   intro-morning, intro-afternoon, intro-evening, outro, desk-chairman, desk-deputy-chairman, desk-general-secretary,
   desk-ceo, desk-cfo, desk-womens-director, desk-director, desk-deputy-director, desk-media-manager (all .mp3).
   WHEN: (1) every time right after the person has pressed a Sign in with Google button on that page and come back (a
   fresh sign-in), and (2) the first time on a new day (day changes at midnight Pakistan time) that a person who is
   already signed in opens one of these pages. Reloading again the same day plays nothing. A person who is signed in
   with the wrong account (not an office holder) hears nothing.
   HOW: the shared Supabase client's signInWithOAuth is wrapped once to leave a small note in localStorage (page name and
   time, valid 15 minutes). Core pages then ask the database (core_my_seat) which office the person holds. The board page
   calls IHCCWelcome.announce(role) from p-board-manage.js. The note is deleted as soon as it is used.
   If the phone blocks sound before the first touch (browser rule), a button "Play welcome message" appears at the top
   of the page and the first touch or key press also starts it. There is no on/off switch (Moosa's decision).
   Add a new office: add its clip, add it to DESK below, and map its name in officeKey or in p-board-manage.js. */
(function () {
  "use strict";
  var BASE = "/audio/welcome/";
  var NOTE = "ihcc_welcome_pending";
  var MAX_AGE = 15 * 60 * 1000;
  var CORE_PAGES = /^\/(core-signin|ch-desk|dc-desk|gs-desk|gs-discipline|ceo-desk|cfo-desk|wd-desk)$/;
  var DESK = {
    "chairman": "desk-chairman",
    "deputy-chairman": "desk-deputy-chairman",
    "general-secretary": "desk-general-secretary",
    "ceo": "desk-ceo",
    "cfo": "desk-cfo",
    "womens-director": "desk-womens-director",
    "director": "desk-director",
    "deputy-director": "desk-deputy-director",
    "media-manager": "desk-media-manager"
  };

  function pagePath() { return String(location.pathname || "/").replace(/\.html$/i, "").replace(/\/+$/, "") || "/"; }
  function leaveNote() { try { localStorage.setItem(NOTE, JSON.stringify({ p: pagePath(), t: Date.now() })); } catch (e) { /* no storage: no welcome */ } }
  function hasNote() {
    try { var v = JSON.parse(localStorage.getItem(NOTE) || "null"); return !!v && v.p === pagePath() && Date.now() - v.t < MAX_AGE; }
    catch (e) { return false; }
  }
  function dropNote() { try { localStorage.removeItem(NOTE); } catch (e) { /* nothing to do */ } }

  /* Once a day (day changes at midnight Pakistan time): the first time a signed-in office holder opens a desk on a new
     day, the welcome plays even without a fresh sign-in. The day number is kept in localStorage, per browser. */
  var DAYKEY = "ihcc_welcome_day";
  function pkDay() { return String(Math.floor((Date.now() + 5 * 3600 * 1000) / 86400000)); }
  function isNewDay() { try { return localStorage.getItem(DAYKEY) !== pkDay(); } catch (e) { return false; } }
  function markDay() { try { localStorage.setItem(DAYKEY, pkDay()); } catch (e) { /* nothing to do */ } }
  /* true when a welcome is due now: a fresh sign-in (note) or the first visit of a new day. Uses up the reason. */
  function due() {
    if (hasNote()) { dropNote(); markDay(); return true; }
    if (isNewDay()) { markDay(); return true; }
    return false;
  }

  function partOfDay() {
    var h = (new Date().getUTCHours() + 5) % 24; /* Pakistan time, UTC+5, no daylight saving */
    return h >= 5 && h < 12 ? "morning" : (h >= 12 && h < 17 ? "afternoon" : "evening");
  }

  /* The three clips are created together so the browser loads the next ones while the first is speaking. */
  var running = false;
  function play(deskKey) {
    if (!DESK[deskKey] || running) return;
    running = true;
    if (window.IHCCSound) { window.IHCCSound.hold(30000); } /* the feedback sounds wait while Zoya speaks */
    var names = ["intro-" + partOfDay(), DESK[deskKey], "outro"];
    var clips = names.map(function (n) { var a = new Audio(BASE + n + ".mp3"); a.preload = "auto"; return a; });
    var i = 0, btn = null, armed = false;
    var EVENTS = ["pointerdown", "touchstart", "keydown"];

    function disarm() {
      if (armed) { EVENTS.forEach(function (e) { document.removeEventListener(e, onTouch, true); }); armed = false; }
      if (btn && btn.parentNode) { btn.parentNode.removeChild(btn); }
      btn = null;
    }
    function onTouch() { disarm(); next(); }
    function blocked() {
      if (armed) return;
      armed = true;
      EVENTS.forEach(function (e) { document.addEventListener(e, onTouch, true); });
      btn = document.createElement("button");
      btn.type = "button"; btn.className = "alt"; btn.id = "welcomePlay";
      btn.textContent = "Play welcome message";
      var host = document.getElementById("main") || document.body;
      host.insertBefore(btn, host.firstChild);
    }
    function next() {
      if (i >= clips.length) { running = false; if (window.IHCCSound) { window.IHCCSound.release(); } return; }
      var a = clips[i++];
      a.onended = next;
      a.onerror = next; /* a missing or broken clip is skipped, the rest still plays */
      var p;
      try { p = a.play(); } catch (e) { next(); return; }
      if (p && typeof p.catch === "function") {
        p.catch(function (err) {
          if (err && err.name === "NotAllowedError") { i--; blocked(); } else { next(); }
        });
      }
    }
    next();
  }

  function officeKey(office) {
    var o = String(office || "");
    if (o === "Chairman") return "chairman";
    if (o === "Deputy Chairman") return "deputy-chairman";
    if (o === "General Secretary") return "general-secretary";
    if (o.indexOf("(CEO)") >= 0) return "ceo";
    if (o.indexOf("(CFO)") >= 0) return "cfo";
    if (o.indexOf("Women's Director") >= 0) return "womens-director";
    return null;
  }

  /* Board page: p-board-manage.js calls this once the role of the signed-in person is known. */
  function announce(roleKey) {
    if (!due()) return;
    play(roleKey);
  }

  var client = window.IHCC && window.IHCC.sb && window.IHCC.sb();
  if (client && client.auth && !client.auth.__welcomeWrapped) {
    var original = client.auth.signInWithOAuth;
    client.auth.signInWithOAuth = function () { leaveNote(); return original.apply(this, arguments); };
    client.auth.__welcomeWrapped = true;
  }

  /* Core pages: ask for the office, then play. Runs after a fresh sign-in only. */
  var checking = false;
  async function coreCheck() {
    if (!client || checking || !(hasNote() || isNewDay())) return;
    checking = true;
    try {
      var s = await client.auth.getSession();
      if (!s.data || !s.data.session) return; /* not back from Google yet: keep the note */
      due(); /* uses up the note and marks today */
      var r = await client.rpc("core_my_seat");
      var d = r && r.data;
      if (r && !r.error && d && d.ok) { play(officeKey(d.office)); }
    } catch (e) { /* the welcome is a courtesy; a failure must never disturb the page */ }
    finally { checking = false; }
  }
  if (client && CORE_PAGES.test(pagePath())) {
    client.auth.onAuthStateChange(function (evt) { if (evt === "SIGNED_IN") { setTimeout(coreCheck, 0); } }); /* later, never inside the auth callback */
    coreCheck();
  }

  window.IHCCWelcome = { announce: announce };
})();
