/* IHCC shared core: the small helpers and the one site setting that many page scripts used to copy.
   Loaded before every page script. Page scripts read these as window.IHCC.<name>.
   To change the Supabase project, change URL and KEY here only. */
(function () {
  "use strict";
  var URL = "https://krkrpcnovdobnscknfnw.supabase.co";
  var KEY = "sb_publishable_ZUJcEJgLgksBWY5Y3NUdKQ_xNIvs6t4";
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  window.IHCC = {
    URL: URL,
    KEY: KEY,
    MONTHS: MONTHS,
    /* address of a public RPC called with fetch, for example rpcUrl("public_core") */
    rpcUrl: function (name) { return URL + "/rest/v1/rpc/" + name; },
    /* make an element: el("p", "text", "class") */
    el: function (tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; },
    /* "5 Dec 2026, 21:15" style date and time for a timestamp */
    when: function (d) { var x = new Date(d); return isNaN(x) ? "" : x.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }); },
    /* "2026-12-05" becomes "5 December 2026" */
    fmtDate: function (v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ""); return m ? (parseInt(m[3], 10) + " " + MONTHS[parseInt(m[2], 10) - 1] + " " + m[1]) : ""; },
    /* "21:15:00" becomes "9:15 PM" */
    fmtTime: function (v) { var m = /^(\d{2}):(\d{2})/.exec(v || ""); if (!m) return ""; var h = parseInt(m[1], 10), ap = h >= 12 ? "PM" : "AM"; h = h % 12; if (h === 0) h = 12; return h + ":" + m[2] + " " + ap; },
    /* player line used in series messages */
    pf: function (p) { return "Display name: " + p.display_name + ".. Real name: " + p.real_name + ".."; },
    /* yes or no question (uses the page dialog when it is loaded) */
    ask: function (q, yes, no) { return window.IHCCDialog ? window.IHCCDialog.ask(q, yes, no) : Promise.resolve(window.confirm(q)); },
    /* readable text for an error */
    errText: function (e) { return window.IHCCErr.text(e); },
    /* throw when a result failed only because of the network, so the page can show Try again */
    netCheck: function (r) { if (r && r.error && window.IHCCLoad.isNetwork(r.error)) throw r.error; },
    /* the status line of a page (element with id "status") */
    say: function (t, err) { var s = document.getElementById("status"); s.textContent = t || ""; s.hidden = !t; s.className = "msg" + (err ? " err" : ""); if (t) s.focus(); }
  };
}());
