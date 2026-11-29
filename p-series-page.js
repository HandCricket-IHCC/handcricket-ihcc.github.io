(function () {
  "use strict";
  var API = "https://krkrpcnovdobnscknfnw.supabase.co/rest/v1/rpc/public_series_list";
  var KEY = "sb_publishable_ZUJcEJgLgksBWY5Y3NUdKQ_xNIvs6t4";
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var BOARDS = {
    AHCB: "Afghanistan Hand Cricket Board", BHCB: "Bangladesh Hand Cricket Board", BCHCI: "Board of Control for Hand Cricket in India", EHCB: "Emirates Hand Cricket Board",
    EWHCB: "England and Wales Hand Cricket Board", HCAN: "Hand Cricket Association of Nepal", HCA: "Hand Cricket Australia", HCSA: "Hand Cricket South Africa",
    NZHC: "New Zealand Hand Cricket", PHCB: "Pakistan Hand Cricket Board", SLHC: "Sri Lanka Hand Cricket", USAHC: "USA Hand Cricket", GHCF: "German Hand Cricket Federation"
  };
  var FORMATS = ["T20", "ODI", "Test"];
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  function fmtDate(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ""); return m ? (parseInt(m[3], 10) + " " + MONTHS[parseInt(m[2], 10) - 1] + " " + m[1]) : ""; }
  function fmtTime(v) { var m = /^(\d{2}):(\d{2})/.exec(v || ""); if (!m) return ""; var h = parseInt(m[1], 10), ap = h >= 12 ? "PM" : "AM"; h = h % 12; if (h === 0) h = 12; return h + ":" + m[2] + " " + ap; }
  function pf(p) { return "Display name: " + p.display_name + ".. Real name: " + p.real_name + ".."; }
  function who(o) { return pf(o) + (o.board === "outside" ? (o.org ? " (" + o.org + ")" : "") : " (" + (BOARDS[o.board] || o.board) + ")"); }
  function line(ul, label, value) { ul.appendChild(el("li", label + ": " + value)); }
  function listText(a) { return a.length <= 1 ? (a[0] || "") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }

  function ordered(fm) {
    var first = function (f) { var a = (fm && fm[f[0]]) || []; return a.length ? a.map(function (m) { return m.d + " " + m.t; }).sort()[0] : null; };
    return FORMATS.map(function (n) { return [n]; }).filter(function (f) { return first(f); }).sort(function (a, b) { var x = first(a), y = first(b); return x < y ? -1 : x > y ? 1 : 0; });
  }
  function render(rows) {
    var box = $("srList"); box.textContent = "";
    if (!rows.length) { $("srMsg").textContent = "There is no upcoming series at the moment."; return; }
    $("srMsg").hidden = true;
    rows.forEach(function (x, n) {
      var sec = el("section"); sec.setAttribute("aria-labelledby", "sr" + n);
      var h = el("h3", x.name + (x.status === "cancelled" ? " (cancelled)" : "")); h.id = "sr" + n; sec.appendChild(h);
      var ul = el("ul");
      line(ul, "Status", x.status === "cancelled" ? "Cancelled" : "Approved");
      line(ul, "Boards", listText((x.boards || []).map(function (b) { return b.display; })));
      ordered(x.formats).forEach(function (fa) {
        var f = fa[0], ms = (x.formats && x.formats[f]) || [];
        if (ms.length) line(ul, f + " series", ms.length + (ms.length === 1 ? " match. " : " matches. ") + ms.map(function (m, i) { return "Match " + (i + 1) + ": " + fmtDate(m.d) + ", " + fmtTime(m.t) + " PKT"; }).join(". ") + ".");
      });
      line(ul, "Reserve date", x.reserve ? fmtDate(x.reserve) : "None");
      if (x.rest) line(ul, "Rest days", x.rest);
      (x.boards || []).forEach(function (b) {
        var c = (x.captains && x.captains[b.code]) || {}, parts = [];
        FORMATS.forEach(function (f) { if (c[f]) parts.push(f + " " + pf(c[f])); });
        if (parts.length) line(ul, "Captains of " + b.display, parts.join(" "));
      });
      line(ul, "Officials", (x.officials || []).map(who).join(" ") || "None");
      line(ul, "Commentators", (x.commentators || []).map(who).join(" ") || "None");
      line(ul, "Live broadcast", x.broadcast && x.broadcast.yes ? "Yes. Channel: " + x.broadcast.channel : "No");
      line(ul, "Prizes", x.prizes || "");
      if (x.sponsor) line(ul, "Sponsor", x.sponsor);
      if (x.edited_at) line(ul, "Changed", "The General Secretary changed this series on " + fmtDate(new Date(x.edited_at).toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" })));
      sec.appendChild(ul); box.appendChild(sec);
    });
  }
  fetch(API, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: "{}" })
    .then(function (r) { return r.json(); })
    .then(function (j) { if (!Array.isArray(j)) throw new Error("x"); render(j); })
    .catch(function () { $("srMsg").textContent = "The series could not be loaded. Please reload the page."; $("srMsg").className = "msg err"; });
})();
