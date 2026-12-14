/* Form drafts (14 Dec 2026, round 4). On the forms people write in (register, complaint, nominations, the board's
   Management page and the desks), what a person types is kept on this device only (localStorage) until it is sent.
   - Coming back to the page later, the text is filled back in, with the line "Your unsent text was brought back." and a
     "Clear the form" button just before the form.
   - When the page sends the form and empties the fields (what every one of these pages does after a successful send),
     the saved copy is removed.
   - Leaving the page with text that is not sent yet: the browser first asks whether to leave.
   Kept: typed words, numbers, dates and times in text boxes and text areas. Never kept: passwords, sign-in codes and
   other secret codes, tick boxes and round options (a statement is always ticked by the person), lists, search boxes.
   Nothing is ever sent anywhere by this file. A saved copy is forgotten after 30 days. */
(function () {
  "use strict";
  var KEEP_DAYS = 30, PREFIX = "ihcc-draft:";
  var store = null; try { store = window.localStorage; store.getItem("x"); } catch (e) { return; }
  if (!store) return;
  var q = ""; try { var b = new URLSearchParams(location.search).get("board"); if (b) q = "?board=" + b.toUpperCase(); } catch (e) {}
  var KEY = PREFIX + location.pathname.replace(/\.html$/, "").replace(/\/+$/, "") + q;
  var TYPES = /^(text|email|tel|url|number|date|time|datetime-local|month|week)$/;
  var SECRET = /pass|otp|pin\b|token|secret|code/i;

  /* forget old copies (any page) */
  (function () {
    var now = Date.now();
    try {
      for (var i = store.length - 1; i >= 0; i--) {
        var k = store.key(i); if (!k || k.indexOf(PREFIX) !== 0) continue;
        var d = null; try { d = JSON.parse(store.getItem(k)); } catch (e) {}
        if (!d || !d.t || now - d.t > KEEP_DAYS * 86400000) store.removeItem(k);
      }
    } catch (e) {}
  }());

  function read() { try { var d = JSON.parse(store.getItem(KEY) || "null"); return d && d.f ? d : { t: Date.now(), f: {} }; } catch (e) { return { t: Date.now(), f: {} }; } }
  function write(d) {
    try {
      var any = false; for (var k in d.f) if (d.f.hasOwnProperty(k) && d.f[k] !== "") { any = true; break; }
      if (any) { d.t = Date.now(); store.setItem(KEY, JSON.stringify(d)); } else store.removeItem(KEY);
    } catch (e) {}
  }
  var draft = read();

  function kept(f) {
    if (!f || !f.id || f.disabled || f.readOnly) return false;
    if (f.closest && (f.closest("form[role=search]") || f.closest(".sitefoot") || f.closest(".sitebar") || f.closest("[data-nodraft]"))) return false;
    if (SECRET.test(f.id) || SECRET.test(f.name || "") || /one-time-code|password/i.test(f.getAttribute("autocomplete") || "")) return false;
    if (f.tagName === "TEXTAREA") return true;
    return f.tagName === "INPUT" && TYPES.test((f.getAttribute("type") || "text").toLowerCase());
  }

  /* saving what the person types (only their own typing counts, never what the page fills in) */
  var touched = {}, restored = {}, saveT = null;
  function saveSoon() { clearTimeout(saveT); saveT = setTimeout(function () { write(draft); }, 300); }
  document.addEventListener("input", function (e) {
    var f = e.target; if (!e.isTrusted || !kept(f)) return;
    touched[f.id] = true; restored[f.id] = true;
    draft.f[f.id] = f.value; saveSoon();
  }, true);
  window.addEventListener("pagehide", function () { clearTimeout(saveT); write(draft); });

  /* filling the text back in, also in forms that a page builds later (after sign-in, or a card of a desk) */
  function notice(fields) {
    var first = fields[0], lab = document.querySelector('label[for="' + first.id + '"]');
    var anchor = first.closest(".field") || (lab && lab.parentNode === first.parentNode ? lab : first);
    var p = document.createElement("p"); p.className = "draftnote";
    var t = document.createElement("span"); t.setAttribute("role", "status"); t.setAttribute("aria-live", "polite");
    var b = document.createElement("button"); b.type = "button"; b.className = "secondary"; b.textContent = "Clear the form"; b.setAttribute("data-draft-clear", "1");
    p.appendChild(t); p.appendChild(document.createTextNode(" ")); p.appendChild(b);
    anchor.parentNode.insertBefore(p, anchor);
    setTimeout(function () { t.textContent = "Your unsent text was brought back."; }, 80);
    b.addEventListener("click", function () {
      fields.forEach(function (f) { if (f.isConnected) { f.value = ""; f.dispatchEvent(new Event("input", { bubbles: true })); } delete draft.f[f.id]; delete touched[f.id]; });
      write(draft);
      b.remove(); t.textContent = "The form is cleared.";
      var f0 = fields.filter(function (f) { return f.isConnected; })[0]; if (f0) f0.focus();
      setTimeout(function () { if (p.isConnected) p.remove(); }, 5000);
    });
  }
  function restore(root) {
    if (!root || !root.querySelectorAll) return;
    var list = root.matches && root.matches("input, textarea") ? [root] : Array.prototype.slice.call(root.querySelectorAll("input, textarea"));
    var got = [];
    list.forEach(function (f) {
      var v = draft.f[f.id];
      if (!v || restored[f.id] || !kept(f)) return;
      restored[f.id] = true;
      if (f.value !== "") return; /* the page already shows something here: leave it */
      f.value = v; f.dispatchEvent(new Event("input", { bubbles: true })); /* page counters (for example "12 of 1000 characters") update */
      got.push(f);
    });
    if (got.length) notice(got);
  }
  function startRestore() {
    var ids = Object.keys(draft.f); if (!ids.length) return;
    restore(document.body);
    if (typeof MutationObserver === "undefined") return;
    var pending = [], t = null;
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { for (var i = 0; i < m.addedNodes.length; i++) if (m.addedNodes[i].nodeType === 1) pending.push(m.addedNodes[i]); });
      clearTimeout(t); t = setTimeout(function () { var p = pending; pending = []; p.forEach(function (n) { if (n.isConnected) restore(n); }); }, 60);
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startRestore); else startRestore();

  /* sent: after a button press the page empties the fields it has sent (or removes the card); then the copy goes */
  var lastSignIn = 0;
  function checkSent() {
    var changed = false;
    Object.keys(draft.f).forEach(function (id) {
      var f = document.getElementById(id);
      if ((!f || f.value === "") && draft.f[id] !== "") { delete draft.f[id]; delete touched[id]; changed = true; }
    });
    if (changed) write(draft);
  }
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("button, a, input[type=submit]") : null; if (!b || !e.isTrusted) return;
    if (/sign in|log in|login/i.test(b.textContent || b.value || "")) lastSignIn = Date.now();
    if (b.getAttribute("data-draft-clear") || !Object.keys(draft.f).length) return;
    [1500, 4000, 8000, 15000].forEach(function (ms) { setTimeout(checkSent, ms); });
  }, true);

  /* leaving with unsent text: the browser asks first (not when the person is going to sign in) */
  window.addEventListener("beforeunload", function (e) {
    if (Date.now() - lastSignIn < 5000) return;
    var open = Object.keys(draft.f).some(function (id) { var f = document.getElementById(id); return f && f.value !== "" && f.value === draft.f[id]; });
    if (!open) return;
    e.preventDefault(); e.returnValue = "";
    return "";
  });

  window.IHCCDraft = { key: KEY, clear: function () { draft = { t: Date.now(), f: {} }; write(draft); } };
}());
