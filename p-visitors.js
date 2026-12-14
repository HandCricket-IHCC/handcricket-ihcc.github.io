/* IHCC Visitors (14 Dec 2026): the owner sees how many people visited, from where, with which device and browser.
   Data comes from the two owner-only database functions admin_visits_summary and admin_visits_recent (sql/2026-12-14_visits_analytics.sql).
   Every list is written as plain text lines, so that a screen reader reads each row as one complete line. */
(function () {
  var sb = window.IHCC.sb(), errText = window.IHCC.errText;
  var app = document.getElementById("app"), msgEl = document.getElementById("msg");
  var days = 7;
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { if (k === "text") n.textContent = attrs[k]; else if (k === "onclick") n.addEventListener("click", attrs[k]); else n.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function msg(t, err, focus) { msgEl.textContent = t || ""; msgEl.className = err ? "err" : ""; if (focus) msgEl.focus(); }
  async function rpc(name, args) {
    var r = await sb.rpc(name, args || {});
    if (r.error) { msg(errText(r.error), true, true); return null; }
    return r.data;
  }
  function signOut() { sb.auth.signOut({ scope: "global" }).then(signedOut); }
  function signedOut() {
    app.textContent = ""; msg("Sign in with the owner Google account.");
    app.appendChild(el("button", { type: "button", text: "Sign in with Google", onclick: function () {
      sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + (location.pathname === "/" || /\.html$/.test(location.pathname) ? location.pathname : location.pathname + ".html"), queryParams: { prompt: "select_account" } } });
    } }));
  }
  function list(title, rows, fmt) {
    app.appendChild(el("h2", { text: title }));
    if (!rows || !rows.length) { app.appendChild(el("p", { class: "muted", text: "Nothing yet." })); return; }
    var ul = el("ul", { class: "plain" });
    rows.forEach(function (r, i) { ul.appendChild(el("li", { text: fmt(r, i) })); });
    app.appendChild(ul);
  }
  function mins(s) { s = Number(s) || 0; return s >= 60 ? Math.floor(s / 60) + " min " + (s % 60) + " sec" : s + " sec"; }
  function pkt(iso) { return new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Karachi", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
  function nameN(r) { return r.name + ": " + r.n; }

  async function show() {
    msg("Loading the visits.");
    var s = await rpc("admin_visits_summary", { p_days: days }); if (!s) return;
    var recent = await rpc("admin_visits_recent", { p_limit: 50 }); if (!recent) return;
    app.textContent = "";
    msg("Signed in as the owner. Showing the last " + days + (days === 1 ? " day." : " days."));
    var bar = el("p"); [[1, "Today (last 24 hours)"], [7, "7 days"], [30, "30 days"], [365, "One year"]].forEach(function (o) {
      bar.appendChild(el("button", { type: "button", class: days === o[0] ? "" : "secondary", text: o[1], onclick: function () { days = o[0]; show(); } })); bar.appendChild(document.createTextNode(" "));
    });
    bar.appendChild(el("button", { type: "button", class: "secondary", text: "Sign out", onclick: signOut })); app.appendChild(bar);

    app.appendChild(el("h2", { text: "In short" }));
    var ul = el("ul", { class: "plain" });
    [s.visits + " page views", s.visitors + " different visitors", s.returning + " page views by returning visitors", "Average time on a page: " + mins(s.avg_seconds), s.bots + " robot visits not counted above"].forEach(function (t) { ul.appendChild(el("li", { text: t })); });
    app.appendChild(ul);
    list("Day by day (Pakistan date)", s.by_day, function (r) { return r.day + ": " + r.visits + " page views, " + r.visitors + " visitors"; });
    list("Most visited pages", s.pages, nameN);
    list("Countries", s.countries, nameN);
    list("Cities", s.cities, nameN);
    list("Browsers", s.browsers, nameN);
    list("Systems and Android versions", s.systems, nameN);
    list("Phone models", s.models, nameN);
    list("Where visitors came from", s.referrers, nameN);
    list("Buttons and links pressed most", s.buttons, nameN);
    list("Errors seen by visitors", s.errors, nameN);
    list("The latest 50 visits", recent, function (r) {
      return pkt(r.created_at) + ", " + r.path + ", " + (r.ip || "no IP") + ", " + (r.city || "unknown city") + " " + (r.country || "") + ", " + (r.browser || "") + " " + (r.browser_ver || "") + ", " +
        (r.os || "") + " " + (r.os_ver || "") + (r.model ? ", " + r.model : "") + ", " + (r.seconds != null ? mins(r.seconds) : "time not known") + (r.is_return ? ", returning" : ", new") + (r.is_bot ? ", robot" : "");
    });
    var h = app.querySelector("h2"); if (h) { h.tabIndex = -1; h.focus(); }
  }

  async function start() {
    var s = await sb.auth.getSession();
    if (!s.data.session) { signedOut(); return; }
    var me = await rpc("admin_me"); if (!me) return;
    if (!me.is_admin || me.role !== "owner") { app.textContent = ""; msg("This page is only for the IHCC owner.", true, true); app.appendChild(el("button", { type: "button", class: "secondary", text: "Sign out", onclick: signOut })); return; }
    show();
  }
  start();
})();
