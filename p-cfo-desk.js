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
    var hid = id === "panel" ? "fnH" : id === "deniedView" ? "deniedH" : (focusLogin ? "loginH" : null);
    if (hid) { $(hid).setAttribute("tabindex", "-1"); $(hid).focus(); }
  }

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
  function pkr(n) { return Number(n).toLocaleString("en-GB") + " PKR"; }
  function renderFin(d) {
    $("fnTotals").textContent = "Came in: " + pkr(d.income) + ". Went out: " + pkr(d.expense) + ". Balance: " + pkr(Number(d.income) - Number(d.expense)) + ".";
    var box = $("fnList"); box.textContent = ""; var ul = el("ul");
    (d.entries || []).forEach(function (e) { ul.appendChild(el("li", e.date + ", " + (e.direction === "in" ? "came in " : "went out ") + pkr(e.amount) + ", " + e.category + (e.note ? ". " + e.note : "") + ".")); });
    box.appendChild(ul); if (!(d.entries || []).length) box.appendChild(el("p", "No entry has been saved."));
    var fb = $("fiList"); fb.textContent = "";
    if (!(d.fines || []).length) { fb.appendChild(el("p", "No fine has been recorded.")); return; }
    d.fines.forEach(function (f, n) {
      var card = el("section", null, "card"); card.setAttribute("aria-labelledby", "fi" + n);
      var h = el("h3", (f.board || "Fine") + ", " + pkr(f.amount) + ", " + (f.status === "given" ? "given in charity" : "waiting")); h.id = "fi" + n; card.appendChild(h);
      if (f.status === "pending") { var bg = window.IHCC.badge(window.IHCC.dueState(f.due_on + "T23:59:59+05:00", f.overdue)); if (bg) card.appendChild(bg); }
      card.appendChild(el("p", "Received " + f.received_on + ". Due by " + f.due_on + (f.overdue ? ". Overdue." : ".") + (f.status === "given" ? " Given to " + f.charity + " on " + f.given_on + "." : "") + (f.note ? " Note: " + f.note : "")));
      if (f.status === "pending") {
        var l1 = el("label", "Charity"); l1.htmlFor = "ch" + n; card.appendChild(l1);
        var i1 = document.createElement("input"); i1.type = "text"; i1.id = "ch" + n; i1.maxLength = 120; i1.autocomplete = "off"; card.appendChild(i1);
        var row = el("div", null, "opt"); var cb = document.createElement("input"); cb.type = "checkbox"; cb.id = "cc" + n; row.appendChild(cb);
        var l2 = el("label", "The Chairman agreed to this charity."); l2.htmlFor = "cc" + n; row.appendChild(l2); card.appendChild(row);
        var p = el("p"); var b = el("button", "Mark as given in charity"); b.type = "button"; b.setAttribute("aria-label", "Mark as given in charity, " + (f.board || "fine") + " " + pkr(f.amount));
        b.addEventListener("click", function () { var me = this; window.IHCC.guard(me, function () { return act("fin_fine_give", { p_id: f.id, p_charity: i1.value, p_chairman: cb.checked, p_given: null, p_note: null }, "Saved. The fine is given in charity.", null, { q: "Mark the fine of " + pkr(f.amount) + (f.board ? " from " + f.board : "") + " as given in charity" + (i1.value.trim() ? " to " + i1.value.trim() : "") + "? This cannot be undone.", yes: "Yes, mark as given" }); }); });
        p.appendChild(b); card.appendChild(p);
      }
      fb.appendChild(card);
    });
  }
  function renderRep(rows) {
    var box = $("rpList"); box.textContent = ""; var ul = el("ul");
    rows.forEach(function (r) { ul.appendChild(el("li", when(r.created_at) + ", " + r.office + ", " + r.kind + ": " + r.body)); });
    box.appendChild(ul); if (!rows.length) box.appendChild(el("p", "No report has been saved."));
  }
  $("fnAdd").addEventListener("click", function () { var me = this, amt = $("fnAmt").value; window.IHCC.guard(me, function () { return act("fin_add", { p_direction: $("fnDir").value, p_date: $("fnDate").value || null, p_amount: $("fnAmt").value ? Number($("fnAmt").value) : null, p_category: $("fnCat").value, p_note: $("fnNote").value }, "The entry is saved.", ["fnDate", "fnAmt", "fnCat", "fnNote"], { q: "Save this entry in the accounts: " + ($("fnDir").value === "in" ? "came in " : "went out ") + (amt ? pkr(amt) : "no amount") + "? An entry cannot be changed later.", yes: "Yes, save the entry" }); }); });
  $("fiAdd").addEventListener("click", function () { var me = this, amt = $("fiAmt").value, bd = $("fiBoard").value.trim(); window.IHCC.guard(me, function () { return act("fin_fine_add", { p_board: $("fiBoard").value, p_amount: $("fiAmt").value ? Number($("fiAmt").value) : null, p_received: $("fiDate").value || null, p_note: $("fiNote").value }, "The fine is recorded. It must be given in charity within thirty days.", ["fiBoard", "fiAmt", "fiDate", "fiNote"], { q: "Record a fine of " + (amt ? pkr(amt) : "no amount") + (bd ? " from " + bd : "") + "? It must then be given in charity within thirty days.", yes: "Yes, record the fine" }); }); });
  $("rpSend").addEventListener("click", function () { act("report_add", { p_office: "CFO", p_kind: $("rpKind").value, p_body: $("rpBody").value }, "Saved for the Board of Directors.", ["rpBody"]); });
  function renderBp(rows) {
    var box = $("bpList"); box.textContent = "";
    if (!rows.length) { box.appendChild(el("p", "No badge price is owed.")); return; }
    rows.forEach(function (q, n) {
      var card = el("section", null, "card"); card.setAttribute("aria-labelledby", "bq" + n);
      var h = el("h3", (q.status === "owed" ? "Number " + q.order + ": " : "Paid: ") + q.player + ", " + q.board + ", " + pkr(q.price)); h.id = "bq" + n; card.appendChild(h);
      card.appendChild(el("p", (q.kind === "left" ? "Left or removed on " : "Accepted on ") + q.owed_since + (q.status === "owed" ? (q.eligible ? ". May be paid now." : ". May be paid from " + q.eligible_from + ".") : ". Paid on " + q.paid_on + ".")));
      if (q.status === "owed") {
        var p = el("p"); var b = el("button", "Mark as paid in full"); b.type = "button"; b.setAttribute("aria-label", "Mark as paid in full: " + q.player + ", " + q.board);
        b.addEventListener("click", function () { var me = this; window.IHCC.guard(me, function () { return act("cfo_badge_paid", { p_id: q.id, p_paid: null, p_note: null }, "Saved. Remember to write it in the accounts.", null, { q: "Mark the badge price of " + pkr(q.price) + " for " + q.player + ", " + q.board + ", as paid in full? This cannot be undone.", yes: "Yes, mark as paid" }); }); });
        p.appendChild(b); card.appendChild(p);
      }
      box.appendChild(card);
    });
  }
  $("bpAdd").addEventListener("click", function () {
    act("cfo_badge_add", { p_board: $("bpBoard").value, p_player: $("bpPlayer").value, p_kind: $("bpKind").value, p_since: $("bpSince").value || null, p_eligible: $("bpElig").value || null, p_price: $("bpPrice").value ? Number($("bpPrice").value) : null, p_note: null }, "Added to the list.", ["bpBoard", "bpPlayer", "bpSince", "bpElig", "bpPrice"]);
  });
  var clearFail = null, afterRetry = false;
  function netFail(retry) {
    if (clearFail) clearFail();
    clearFail = window.IHCCLoad.failure($("status"), "The desk could not be loaded.", "loading the desk", function () { afterRetry = true; retry(); });
  }
  async function loadInner(keepStatus) {
    var f = await sb.rpc("fin_list"); netCheck(f);
    if (f.error) { $("deniedText").textContent = cleanErr(f.error.message) || "The check could not be completed."; show("deniedView"); return false; }
    renderFin(f.data || {});
    var bq = await sb.rpc("cfo_badge_list"); netCheck(bq); if (!bq.error) renderBp(bq.data || []);
    var r = await sb.rpc("report_list", { p_office: "CFO" }); netCheck(r); if (!r.error) renderRep(r.data || []);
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
