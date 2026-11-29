(function () {
  "use strict";
  var box = document.getElementById("srBox"), panel = document.getElementById("panel");
  if (!box || !panel) return;
  var mode = box.getAttribute("data-mode"), busy = false, loaded = false;
  var BOARDS = {
    AHCB: "Afghanistan Hand Cricket Board", BHCB: "Bangladesh Hand Cricket Board", BCHCI: "Board of Control for Hand Cricket in India", EHCB: "Emirates Hand Cricket Board",
    EWHCB: "England and Wales Hand Cricket Board", HCAN: "Hand Cricket Association of Nepal", HCA: "Hand Cricket Australia", HCSA: "Hand Cricket South Africa",
    NZHC: "New Zealand Hand Cricket", PHCB: "Pakistan Hand Cricket Board", SLHC: "Sri Lanka Hand Cricket", USAHC: "USA Hand Cricket", GHCF: "German Hand Cricket Federation"
  };
  var FORMATS = [["T20", "T20"], ["ODI", "ODI"], ["Test", "Test"]];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var ST = { sent: "Waiting for the other boards", changes: "A board asked for changes", with_gs: "Waiting for the General Secretary", approved: "Approved", refused: "Refused", lapsed: "Lapsed", withdrawn: "Withdrawn", cancelled: "Cancelled", stopped: "Stopped by the Chairman" };
  function sb() { return window.__ihccSb; }
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  function clean(m) { var t = String(m || "Something went wrong."); return t.replace(/^E\|[a-z]+\|/, ""); }
  function when(t) { return new Date(t).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" }) + " PKT"; }
  function fmtDate(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ""); return m ? (parseInt(m[3], 10) + " " + MONTHS[parseInt(m[2], 10) - 1] + " " + m[1]) : ""; }
  function fmtTime(v) { var m = /^(\d{2}):(\d{2})/.exec(v || ""); if (!m) return ""; var h = parseInt(m[1], 10), ap = h >= 12 ? "PM" : "AM"; h = h % 12; if (h === 0) h = 12; return h + ":" + m[2] + " " + ap; }
  function listText(a) { return a.length <= 1 ? (a[0] || "") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
  function say(t, err) {
    var s = document.getElementById("status"); if (!s) return;
    s.textContent = t || ""; s.hidden = !t; s.className = "msg" + (err ? " err" : ""); if (t) s.focus();
  }
  var uid = 0;
  function field(label, ctl) {
    var d = el("div", null, "fieldrow"), id = "sr" + (++uid), l = el("label", label); ctl.id = id; l.setAttribute("for", id); d.appendChild(l); d.appendChild(ctl); return d;
  }
  function btn(text, fn, cls, aria) {
    var b = el("button", text, cls || ""); b.type = "button"; if (aria) b.setAttribute("aria-label", aria);
    b.addEventListener("click", function () { if (busy) return; busy = true; Promise.resolve(fn()).catch(function (e) { say(clean(e && e.message), true); }).then(function () { busy = false; }); });
    return b;
  }
  async function rpc(name, args) { var r = await sb().rpc(name, args || {}); if (r.error) throw r.error; return r.data; }
  function pf(p) { return "Display name: " + p.display_name + ".. Real name: " + p.real_name + ".."; }
  function who(o) { return pf(o) + (o.board === "outside" ? (o.org ? " (" + o.org + ")" : "") : " (" + (BOARDS[o.board] || o.board) + ")"); }
  function line(ul, label, value) { ul.appendChild(el("li", label + ": " + value)); }

  function summary(sp) {
    var d = sp.data || {}, ul = el("ul");
    line(ul, "Series name", d.name || sp.name || "");
    line(ul, "Code", sp.code);
    line(ul, "Boards", listText(sp.boards.map(function (b) { return b.display + (b.role === "proposer" ? " (proposer)" : ""); })));
    line(ul, "Accepted by", sp.boards.filter(function (b) { return b.accepted; }).map(function (b) { return b.display; }).join(", ") || "No board yet");
    FORMATS.forEach(function (f) {
      var ms = (d.formats && d.formats[f[0]]) || [];
      line(ul, f[1] + " series", ms.length ? ms.length + (ms.length === 1 ? " match. " : " matches. ") + ms.map(function (m, i) { return "Match " + (i + 1) + ": " + fmtDate(m.d) + ", " + fmtTime(m.t); }).join(". ") + "." : "Not played");
    });
    line(ul, "Reserve date", d.reserve ? fmtDate(d.reserve) : "None");
    line(ul, "Rest days", d.rest || "None");
    line(ul, "Clash with IHCC events", d.clash || "none");
    sp.boards.forEach(function (b) {
      var c = (d.captains && d.captains[b.code]) || {}, parts = [];
      FORMATS.forEach(function (f) { if (c[f[0]]) parts.push(f[1] + " " + pf(c[f[0]])); });
      line(ul, "Captains of " + b.display, parts.join(" ") || "Not chosen");
    });
    line(ul, "Officials", (d.officials || []).map(who).join(" ") || "None");
    line(ul, "Officials are", d.pay === "paid" ? "Paid. " + (d.pay_text || "") : "Volunteers. No cost");
    line(ul, "Commentators", (d.commentators || []).map(who).join(" ") || "None");
    line(ul, "Live broadcast", d.broadcast && d.broadcast.yes ? "Yes. Channel: " + d.broadcast.channel : "No");
    line(ul, "Budget", d.budget || "");
    line(ul, "Prizes", d.prizes || "");
    if (sp.sponsor) {
      var s = d.sponsor || {};
      line(ul, "Sponsor", (s.name || "") + (s.type ? " (" + s.type + ")" : ""));
      line(ul, "Amount given", s.amount || ""); line(ul, "Where the money will be used", s.use || "");
      line(ul, "What the sponsor gets in return", s.ret || ""); line(ul, "Proof that the sponsor agreed", s.proof || "");
    } else line(ul, "Sponsor", "No sponsor");
    return ul;
  }

  async function list() {
    box.textContent = "";
    var rows = await rpc("gs_series_list");
    var ul = el("ul");
    rows.forEach(function (x) {
      var li = el("li", (x.name || "Unnamed series") + " (" + x.code + "): " + ST[x.status] + ". " + x.boards + ". " + (x.sponsor ? "With a sponsor. " : "") + (x.first_match_ts ? "First match " + when(x.first_match_ts) + "." : "") + (x.decision_note ? " Note: " + x.decision_note : ""));
      li.appendChild(document.createTextNode(" "));
      li.appendChild(btn("Open", function () { return open(x.id); }, "alt", "Open the series " + (x.name || "Unnamed series") + ", " + x.code));
      ul.appendChild(li);
    });
    if (!rows.length) ul.appendChild(el("li", "No series proposal has reached this stage yet."));
    box.appendChild(ul);
    box.appendChild(btn("Reload the list", list, "alt"));
  }

  async function open(id) {
    var sp = await rpc("gs_series_get", { p_id: id });
    box.textContent = "";
    box.appendChild(btn("Back to the list", list, "alt"));
    var h = el("h3", (sp.name || "Unnamed series") + " (" + sp.code + ")"); h.tabIndex = -1; box.appendChild(h);
    box.appendChild(el("p", "Status: " + ST[sp.status] + "." + (sp.decision_note ? " Note: " + sp.decision_note : "")));
    if (sp.status === "with_gs" && sp.first_match_ts) box.appendChild(el("p", "You must decide before " + when(new Date(sp.first_match_ts).getTime() - 2 * 864e5) + ". After that the proposal is refused automatically."));
    box.appendChild(summary(sp));
    var note = document.createElement("input"); note.type = "text"; note.maxLength = 400; note.autocomplete = "off";
    if (mode === "gs" && sp.status === "with_gs") {
      var tick = null;
      if (sp.sponsor) {
        var wrap = el("div", null, "fieldrow"), cb = document.createElement("input"); cb.type = "checkbox"; cb.id = "srTick";
        var l = el("label", "I have confirmed that the sponsor's money has reached the IHCC account"); l.setAttribute("for", "srTick"); wrap.appendChild(cb); wrap.appendChild(l); box.appendChild(wrap); tick = cb;
      }
      box.appendChild(field("Note. Needed to refuse (5 to 400 characters). Optional to approve", note));
      box.appendChild(btn("Approve the series", async function () {
        await rpc("gs_series_decide", { p_id: sp.id, p_approve: true, p_note: note.value, p_sponsor_ok: tick ? tick.checked : false });
        await open(sp.id); say("Approved. Announce it within twenty-four hours and tell the CEO.");
      }));
      box.appendChild(btn("Refuse the series", async function () {
        await rpc("gs_series_decide", { p_id: sp.id, p_approve: false, p_note: note.value, p_sponsor_ok: false });
        await open(sp.id); say("Refused. The reason is on the record.");
      }, "alt"));
    }
    if (mode === "gs" && sp.status === "approved") {
      box.appendChild(el("p", "If a board has told you that this series must be cancelled, write the reason and cancel it. This cannot be undone."));
      box.appendChild(field("Reason for cancelling (5 to 400 characters)", note));
      box.appendChild(btn("Cancel the series", async function () {
        if (!confirm("Cancel this series?")) return;
        await rpc("gs_series_cancel", { p_id: sp.id, p_note: note.value }); await open(sp.id); say("The series is cancelled.");
      }, "alt"));
    }
    if (mode === "ch" && (sp.status === "with_gs" || sp.status === "approved")) {
      box.appendChild(el("p", "Emergency power: you may stop this series. The Directors confirm it within fourteen days."));
      box.appendChild(field("Reason for stopping (5 to 400 characters)", note));
      box.appendChild(btn("Stop the series", async function () {
        if (!confirm("Stop this series?")) return;
        await rpc("chairman_series_stop", { p_id: sp.id, p_note: note.value }); await open(sp.id); say("The series is stopped. Tell the Directors.");
      }, "alt"));
    }
    var lg = el("h4", "History"); box.appendChild(lg); var lu = el("ul");
    (sp.log || []).forEach(function (x) { lu.appendChild(el("li", when(x.at) + ": " + x.action + (x.detail && x.detail.note ? ". " + x.detail.note : "") + (x.detail && x.detail.why ? ". " + x.detail.why : ""))); });
    box.appendChild(lu); h.focus();
  }

  function go() {
    if (panel.hidden || loaded) return; loaded = true;
    list().catch(function (e) { loaded = false; box.textContent = ""; box.appendChild(el("p", clean(e && e.message))); });
  }
  new MutationObserver(go).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
  go();
})();
