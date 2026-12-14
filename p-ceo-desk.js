(function () {
  var say = window.IHCC.say, el = window.IHCC.el, cleanErr = window.IHCC.errText, when = window.IHCC.when, netCheck = window.IHCC.netCheck;
  var URL_ = window.IHCC.URL;
  var KEY = window.IHCC.KEY;
  var sb = window.IHCC.sb();
  var $ = function (id) { return document.getElementById(id); };
  var busy = false;
  window.__ihccSb = sb;
  function show(id, focusLogin) {
    ["loginView", "deniedView", "panel"].forEach(function (v) { $(v).hidden = v !== id; });
    var hid = id === "panel" ? "cwH" : id === "deniedView" ? "deniedH" : (focusLogin ? "loginH" : null);
    if (hid) { $(hid).setAttribute("tabindex", "-1"); $(hid).focus(); }
  }

  var KIND = { tournament: "Tournament or series", official: "Officials or commentators", broadcast: "Broadcast", prize: "Prizes", unfinished_match: "Match not completed", sponsor_contact: "Sponsor contact" };
  /* confirm (14 Dec 2026): { q, yes, danger } asks first, safe button first, for a step that cannot be undone.
     busy stops a double tap from saving twice; light steps (a note, a report) stay one tap. */
  async function act(fn, args, done, reset, confirm) {
    if (busy) return;
    if (confirm && !(await window.IHCC.ask(confirm.q, confirm.yes, "No, go back", { danger: !!confirm.danger }))) return;
    if (busy) return; busy = true;
    var r;
    try { r = await sb.rpc(fn, args); }
    catch (e) { say(cleanErr(e), true); return; }
    finally { busy = false; }
    if (r.error) { say(cleanErr(r.error.message), true); return; }
    (reset || []).forEach(function (i) { var e = $(i); if (e.type === "checkbox") e.checked = false; else e.value = ""; });
    say(done); load(true);
  }
  function renderWork(rows) {
    var box = $("cwList"); box.textContent = "";
    if (!rows.length) { box.appendChild(el("p", "Nothing has been added yet.")); return; }
    rows.forEach(function (w, n) {
      var card = el("section", null, "card"); card.setAttribute("aria-labelledby", "cw" + n);
      var h = el("h3", KIND[w.kind] + ": " + w.title + " (" + w.status + ")"); h.id = "cw" + n; card.appendChild(h);
      if (w.status === "open") card.appendChild(window.IHCC.badge(w.date ? window.IHCC.dueState(w.date + "T23:59:59+05:00", false) : "open"));
      card.appendChild(el("p", (w.board ? "Board: " + w.board + ". " : "") + (w.date ? "Date: " + w.date + ". " : "") + (w.note ? "Note: " + w.note : "")));
      if (w.status === "open") {
        var p = el("p");
        [["Done", "done"], ["Cancelled", "cancelled"]].forEach(function (x) {
          var b = el("button", x[0], "alt"); b.type = "button"; b.setAttribute("aria-label", x[0] + ": " + w.title);
          b.addEventListener("click", function () { window.IHCC.guard(b, function () { return act("ceo_set", { p_id: w.id, p_status: x[1], p_note: null }, "Saved.", null,
            x[1] === "done" ? { q: "Mark " + w.title + " as done? It leaves the open list and cannot be opened again.", yes: "Yes, mark as done" } : { q: "Mark " + w.title + " as cancelled? It leaves the open list and cannot be opened again.", yes: "Yes, mark as cancelled", danger: true }); }); });
          p.appendChild(b); p.appendChild(document.createTextNode(" "));
        });
        card.appendChild(p);
      }
      box.appendChild(card);
    });
  }
  function renderRep(rows) {
    var box = $("rpList"); box.textContent = ""; var ul = el("ul");
    rows.forEach(function (r) { ul.appendChild(el("li", when(r.created_at) + ", " + r.office + ", " + r.kind + ": " + r.body)); });
    box.appendChild(ul); if (!rows.length) box.appendChild(el("p", "No report has been saved."));
  }
  $("cwAdd").addEventListener("click", function () { var d = $("cwDate").value; act("ceo_add", { p_kind: $("cwKind").value, p_title: $("cwTitle").value, p_board: $("cwBoard").value, p_date: d || null, p_note: $("cwNote").value }, "Added.", ["cwTitle", "cwBoard", "cwDate", "cwNote"]); });
  $("rpSend").addEventListener("click", function () { act("report_add", { p_office: "CEO", p_kind: $("rpKind").value, p_body: $("rpBody").value }, "Saved for the Board of Directors.", ["rpBody"]); });
  var clearFail = null, afterRetry = false;
  function netFail(retry) {
    if (clearFail) clearFail();
    clearFail = window.IHCCLoad.failure($("status"), "The desk could not be loaded.", "loading the desk", function () { afterRetry = true; retry(); });
  }
  async function loadInner(keepStatus) {
    var w = await sb.rpc("ceo_list"); netCheck(w);
    if (w.error) { $("deniedText").textContent = cleanErr(w.error.message) || "The check could not be completed."; show("deniedView"); return false; }
    renderWork(w.data || []);
    var r = await sb.rpc("report_list", { p_office: "CEO" }); netCheck(r); if (!r.error) renderRep(r.data || []);
    if (!keepStatus) say("");
    return true;
  }

  async function load(keepStatus) {
    try { return await loadInner(keepStatus); }
    catch (e) {
      if (keepStatus && window.IHCCLoad.isNetwork(e)) { netFail(function () { load(true); }); return false; }
      throw e;
    }
  }
  async function start() {
    if (busy) return; busy = true;
    try {
      var s = await sb.auth.getSession();
      if (!s.data.session) { show("loginView"); return; }
      $("who").textContent = window.IHCC.signedIn(s.data.session.user.email);
      var ok;
      try { ok = await load(false); }
      catch (e) { if (window.IHCCLoad.isNetwork(e)) { netFail(start); return; } throw e; }
      if (ok) { show("panel"); if (afterRetry) { afterRetry = false; window.IHCCLoad.focusHeading("#panel"); } }
    } catch (e) {
      if (window.IHCCLoad.isNetwork(e)) netFail(start); else throw e;
    } finally { busy = false; }
  }
  $("signIn").addEventListener("click", function () {
    sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin + (window.location.pathname === "/" || /\.html$/.test(window.location.pathname) ? window.location.pathname : window.location.pathname + ".html"), queryParams: { prompt: "select_account" } } });
  });
  $("reload").addEventListener("click", function () { load(false).catch(function (e) { if (window.IHCCLoad.isNetwork(e)) netFail(function () { load(false).catch(function () {}); }); }); });
  async function out() { await sb.auth.signOut({ scope: "global" }); $("who").textContent = ""; say("You are signed out."); show("loginView", true); }
  $("signOut").addEventListener("click", out); $("signOut2").addEventListener("click", out);
  sb.auth.onAuthStateChange(function (evt) { if (evt === "SIGNED_IN") start(); });
  start();
})();
