(function () {
  "use strict";
  var el = window.IHCC.el;
  var panel = document.getElementById("panel"), sec = document.getElementById("todayBox");
  if (!panel || !sec) return;
  var office = panel.getAttribute("data-office") || "", loaded = false;
  var body = document.getElementById("todayBody");
  var live = el("p", "", "hint"); live.setAttribute("role", "status"); body.parentNode.insertBefore(live, body);
  function sb() { return window.__ihccSb; }
  function when(t) { return new Date(t).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" }) + " PKT"; }
  async function rpc(name) { var r = await sb().rpc(name); if (r.error) throw r.error; return r.data; }
  // A refusal or a missing list is shown as "nothing"; a problem with the internet is not hidden, it stops the load so Try again can appear.
  function lost(e) { if (window.IHCCLoad && window.IHCCLoad.isNetwork(e)) throw e; }
  function list(items, empty) {
    if (!items.length) return el("p", empty);
    var ul = el("ul"); items.forEach(function (t) { ul.appendChild(el("li", t)); }); return ul;
  }
  async function load(fromUser) {
    var out = document.createElement("div"); body.setAttribute("aria-busy", "true");
    var due = [], ser = [], cm = null, jn = null;
    try { due = await rpc("core_due_list"); } catch (e) { lost(e); due = []; }
    try { ser = await rpc("gs_series_list"); } catch (e) { lost(e); ser = []; }
    if (office === "General Secretary") {
      try { var c = await rpc("gs_cmp_queue"); cm = (c && c.items) || []; } catch (e) { lost(e); cm = null; }
      try { var j = await rpc("gs_join_queue"); jn = (j && j.items) || []; } catch (e) { lost(e); jn = null; }
    }
    var mine = due.filter(function (x) { return x.office === office; }), others = due.filter(function (x) { return x.office !== office; });
    function line(x) { return (x.overdue ? "Late. " : "") + x.what + ", by " + when(x.due) + "."; }
    out.appendChild(el("h3", "For your office, in the next fourteen days"));
    out.appendChild(list(mine.map(line), "Nothing is due for your office in the next fourteen days."));
    var pend = ser.filter(function (x) { return x.status === "with_gs" && x.first_match_ts; });
    out.appendChild(el("h3", "Series proposals"));
    if (pend.length) {
      var soon = pend.map(function (x) { return new Date(x.first_match_ts).getTime() - 2 * 864e5; }).sort(function (a, b) { return a - b; })[0];
      out.appendChild(el("p", pend.length + (pend.length === 1 ? " proposal is" : " proposals are") + " with the General Secretary. The nearest decision must be made before " + when(soon) + "."));
    } else out.appendChild(el("p", "No proposal is waiting for the General Secretary."));
    if (office === "General Secretary") {
      out.appendChild(el("h3", "Complaints and joining"));
      var L = [];
      if (cm) L.push(cm.length + (cm.length === 1 ? " complaint is open." : " complaints are open.") + (cm.filter(function (x) { return x.ack_overdue; }).length ? " " + cm.filter(function (x) { return x.ack_overdue; }).length + " not yet acknowledged and late." : ""));
      if (jn) L.push(jn.length + (jn.length === 1 ? " joining request is" : " joining requests are") + " waiting for your decision.");
      out.appendChild(list(L, "The complaint and joining lists could not be loaded."));
    }
    if (office === "Deputy Chairman") {
      out.appendChild(el("h3", "World Test Championship"));
      try {
        var w = await rpc("dc_wtc_work");
        var oo = (w.open || []).filter(function (m) { return (m.objections || []).some(function (x) { return x.status === "open"; }); }).length;
        out.appendChild(list([(w.pending_proposals || 0) + " series waiting for your decision.", (w.due || []).length + " matches are past the start time and wait for a result.", oo + " objections wait for your decision."], ""));
      } catch (e) { lost(e); out.appendChild(el("p", "The World Test Championship work could not be loaded.")); }
    }
    if (others.length) { out.appendChild(el("h3", "Due for other offices")); out.appendChild(list(others.map(function (x) { return x.office + ": " + line(x); }), "")); }
    var b = el("button", "Reload", "alt"); b.type = "button"; b.addEventListener("click", function () { load(true).catch(failed); }); out.appendChild(b);
    body.textContent = ""; while (out.firstChild) body.appendChild(out.firstChild); body.removeAttribute("aria-busy");
    /* after the person pressed Reload the button they pressed is gone: put focus on the first heading and say that the list is updated */
    if (fromUser) { var h = body.querySelector("h3"); if (h) { h.tabIndex = -1; h.focus(); } live.textContent = ""; setTimeout(function () { live.textContent = "Updated."; }, 80); }
  }
  function failed(e) {
    loaded = false; body.textContent = ""; body.removeAttribute("aria-busy");
    if (window.IHCCLoad && window.IHCCLoad.isNetwork(e)) {
      var line = el("p"); body.appendChild(line);
      window.IHCCLoad.failure(line, "Today's work could not be loaded.", "loading today's work", function () { loaded = true; load().catch(failed); });
    } else body.appendChild(el("p", "Today's work could not be loaded. Choose another section or reload the page."));
  }
  function go() { if (panel.hidden || loaded) return; loaded = true; load().catch(failed); }
  new MutationObserver(go).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
  go();
})();
