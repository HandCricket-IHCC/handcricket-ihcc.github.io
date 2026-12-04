(function () {
  "use strict";
  var box = document.getElementById("cwBox"), panel = document.getElementById("panel");
  if (!box || !panel) return;
  var el = window.IHCC.el, ask = window.IHCC.ask, busy = false, loaded = false, uid = 0;
  function sb() { return window.__ihccSb; }
  function clean(m) { return window.IHCCErr.text(m); }
  function when(t) { return t ? new Date(t).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" }) + " PKT" : ""; }
  function say(t, err) { var s = document.getElementById("status"); if (!s) return; s.textContent = t || ""; s.hidden = !t; s.className = "msg" + (err ? " err" : ""); if (t) s.focus(); }
  async function rpc(name, args) { var r = await sb().rpc(name, args || {}); if (r.error) throw r.error; return r.data; }
  function field(label, ctl) { var d = el("div", null, "fieldrow"), id = "cw" + (++uid), l = el("label", label); ctl.id = id; l.setAttribute("for", id); d.appendChild(l); d.appendChild(ctl); return d; }
  function input(max) { var i = document.createElement("input"); i.type = "text"; i.maxLength = max; i.autocomplete = "off"; return i; }
  function select(o) { var s = document.createElement("select"); o.forEach(function (x) { var p = el("option", x[1]); p.value = x[0]; s.appendChild(p); }); return s; }
  function resultText(m) {
    var w = m.winner === m.a ? m.a_display : m.b_display;
    var t = m.result === "win" ? w + " won" : m.result === "walkover" ? w + " won by walkover" : m.result === "tie" ? "Tied" : "Drawn";
    if (m.score_a || m.score_b) t += ". Scores: " + m.a_display + " " + (m.score_a || "-") + ", " + m.b_display + " " + (m.score_b || "-");
    return t;
  }
  function form(m) {
    var c = el("div", null, "card");
    c.appendChild(el("h3", m.a_display + " and " + m.b_display + ", Test " + m.no + (m.series_name ? " of " + m.series_name : "")));
    c.appendChild(el("p", "Locked result: " + resultText(m) + ". Entered " + when(m.entered_at) + "."));
    var res = select([["win", "One board won"], ["tie", "Tied"], ["draw", "Drawn"]]), win = select([[m.a, m.a_display], [m.b, m.b_display]]);
    var sa = input(40), sbx = input(40), why = input(400);
    c.appendChild(field("Correct result", res)); var wf = field("Which board won", win); c.appendChild(wf);
    res.addEventListener("change", function () { wf.hidden = res.value !== "win"; });
    c.appendChild(field("Score of " + m.a_display + " (optional)", sa)); c.appendChild(field("Score of " + m.b_display + " (optional)", sbx));
    c.appendChild(field("The Core Committee decision and the reason (needed)", why));
    var b = el("button", "Correct this locked result"); b.type = "button"; b.setAttribute("aria-label", "Correct the locked result: " + m.a_display + " and " + m.b_display + ", Test " + m.no);
    b.addEventListener("click", function () {
      if (busy) return; busy = true;
      Promise.resolve().then(async function () {
        if (!(await ask("Correct this locked result? The reason is recorded and both boards are told.", "Yes, correct it", "No, go back"))) return;
        await rpc("ch_wtc_correct", { p_match: m.id, p_result: res.value, p_winner: res.value === "win" ? win.value : null, p_score_a: sa.value, p_score_b: sbx.value, p_reason: why.value });
        say("The result is corrected."); loaded = false; await load();
      }).catch(function (e) { say(clean(e && e.message), true); }).then(function () { busy = false; });
    });
    c.appendChild(b); return c;
  }
  async function load() {
    var rows = await rpc("ch_wtc_locked"); box.textContent = "";
    if (!rows.length) box.appendChild(el("p", "No World Test Championship result is locked yet."));
    rows.forEach(function (m) { box.appendChild(form(m)); }); loaded = true;
  }
  function tryLoad() { if (loaded || panel.hidden) return; load().catch(function (e) { box.textContent = ""; box.appendChild(el("p", "This section could not be loaded. " + clean(e && e.message))); }); }
  new MutationObserver(tryLoad).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
  tryLoad();
})();
