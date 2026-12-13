(function () {
  var cleanErr = window.IHCC.errText, when = window.IHCC.when;
  var URL_ = window.IHCC.URL;
  var KEY = window.IHCC.KEY;
  var sb = window.supabase.createClient(URL_, KEY, { global: { fetch: window.IHCC.timedFetch }, auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, lock: function (name, timeout, fn) { return fn(); } } });
  var $ = function (id) { return document.getElementById(id); };
  var busy = false;
  var STATUS = { received: "Received. Waiting for the written receipt.", acknowledged: "Acknowledged. The accused has been told and has three days to answer.", answered: "The accused has answered.", investigation: "With the investigating officer.", report_in: "The report is in. The Core Committee decides.", decided: "Decided.", closed: "Closed.", withdrawn: "Withdrawn." };
  function say(t, err) { var s = $("status"); s.textContent = t || ""; s.hidden = !t; s.className = "msg" + (err ? " err" : ""); }
  function show(id, focusLogin) {
    $("loginView").hidden = id !== "login"; $("panel").hidden = id !== "panel";
    var h = id === "panel" ? "formH" : (focusLogin ? "loginH" : null);
    if (h) { $(h).setAttribute("tabindex", "-1"); $(h).focus(); }
  }
  async function loadMine() {
    var r = await sb.rpc("cmp_my_list"); var ul = $("mine"); ul.textContent = "";
    if (r.error && window.IHCCLoad.isNetwork(r.error)) { var ne = new Error("network"); ne.net = true; throw ne; }
    var rows = (!r.error && r.data) || [];
    rows.forEach(function (c) {
      var t = c.receipt + ", against " + c.against + ", sent " + when(c.created_at) + ". " + (STATUS[c.status] || c.status);
      if (c.answer_due_at && c.status === "acknowledged") t += " Answer due " + when(c.answer_due_at) + ".";
      if (c.report_due_at && c.status === "investigation") t += " Report due " + when(c.report_due_at) + ".";
      var li = document.createElement("li"); li.textContent = t; ul.appendChild(li);
    });
    if (!rows.length) { var li = document.createElement("li"); li.textContent = "None."; ul.appendChild(li); }
  }
  async function start() {
    if (busy) return; busy = true;
    try {
      var s = await sb.auth.getSession();
      if (!s.data.session) { show("login"); return; }
      $("who").textContent = "Signed in as " + s.data.session.user.email;
      try { await loadMine(); }
      catch (e) {
        if (e.net || window.IHCCLoad.isNetwork(e)) {
          show("panel"); window.IHCCLoad.failure($("status"), "Your complaints could not be loaded.", "loading your complaints", function () { start(); });
          return;
        }
        throw e;
      }
      show("panel");
      say("");
    } finally { busy = false; }
  }
  $("kind").addEventListener("change", function () { $("officeRow").hidden = $("kind").value !== "officer"; });
  $("send").addEventListener("click", async function () {
    if (busy) return;
    var sum = window.IHCC.form.run([
      { id: "kind", ok: !!$("kind").value, text: "Choose who the complaint is against." },
      { id: "office", ok: $("kind").value !== "officer" || !!$("office").value, text: "Choose which office." },
      { id: "against", ok: !!$("against").value.trim(), text: "Write the name." },
      { id: "what", ok: !!$("what").value.trim(), text: "Write what happened." }
    ]);
    if (sum) { say(sum, true); return; }
    busy = true; $("send").disabled = true;
    var r = await sb.rpc("cmp_submit", { p_against_kind: $("kind").value, p_against_office: $("office").value, p_against_text: $("against").value, p_what: $("what").value,
      p_proof: $("proof").value, p_incident: $("when").value || null, p_serious: $("serious").checked, p_child: $("child").checked, p_hide: $("hide").checked });
    busy = false; $("send").disabled = false;
    if (r.error) { say(cleanErr(r.error.message), true); $("status").focus(); return; }
    ["against", "what", "proof", "when"].forEach(function (i) { $(i).value = ""; });
    ["serious", "child", "hide"].forEach(function (i) { $(i).checked = false; }); $("kind").value = ""; $("officeRow").hidden = true;
    await loadMine();
    say("Your complaint is received. Your receipt code is " + r.data.receipt + ". The General Secretary acknowledges it in writing within twenty-four hours.");
    $("status").setAttribute("tabindex", "-1"); $("status").focus();
  });
  $("signIn").addEventListener("click", function () {
    sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin + (window.location.pathname === "/" || /\.html$/.test(window.location.pathname) ? window.location.pathname : window.location.pathname + ".html"), queryParams: { prompt: "select_account" } } });
  });
  $("signOut").addEventListener("click", async function () { await sb.auth.signOut({ scope: "global" }); $("who").textContent = ""; say("You are signed out."); show("login", true); });
  sb.auth.onAuthStateChange(function (evt) { if (evt === "SIGNED_IN") start(); });
  start();
})();
