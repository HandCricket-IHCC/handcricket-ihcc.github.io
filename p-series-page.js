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

  var HOURS = 2; /* length used for calendar entries */
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function startMs(m) { var a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(m.d || ""), b = /^(\d{2}):(\d{2})/.exec(m.t || ""); if (!a || !b) return NaN; return Date.UTC(+a[1], +a[2] - 1, +a[3], +b[1] - 5, +b[2]); }
  function dayName(v) { var a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ""); return a ? DAYS[new Date(Date.UTC(+a[1], +a[2] - 1, +a[3])).getUTCDay()] : ""; }
  function two(n) { return (n < 10 ? "0" : "") + n; }
  function icsStamp(ms) { var d = new Date(ms); return d.getUTCFullYear() + two(d.getUTCMonth() + 1) + two(d.getUTCDate()) + "T" + two(d.getUTCHours()) + two(d.getUTCMinutes()) + "00Z"; }
  function icsText(t) { return String(t).replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n"); }
  function localText(ms) {
    try { return new Date(ms).toLocaleString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" }); } catch (e) { return ""; }
  }
  function matchList(x) {
    var out = [];
    FORMATS.forEach(function (f) {
      var ms = (x.formats && x.formats[f]) || [];
      ms.forEach(function (m, i) { var t = startMs(m); if (!isNaN(t)) out.push({ f: f, n: i + 1, of: ms.length, d: m.d, t: m.t, ms: t }); });
    });
    out.sort(function (a, b) { return a.ms - b.ms; });
    return out;
  }
  function matchTitle(x, m) { return x.name + ": " + m.f + " match " + m.n + " of " + m.of + " (" + listText((x.boards || []).map(function (b) { return b.display; })) + ")"; }
  function ics(x, list) {
    var L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//IHCC//Series//EN", "CALSCALE:GREGORIAN"];
    list.forEach(function (m) {
      L.push("BEGIN:VEVENT", "UID:" + x.name.replace(/[^A-Za-z0-9]/g, "") + "-" + m.f + m.n + "-" + m.d + "@ihcc", "DTSTAMP:" + icsStamp(Date.now()), "DTSTART:" + icsStamp(m.ms), "DTEND:" + icsStamp(m.ms + HOURS * 3600000),
        "SUMMARY:" + icsText(matchTitle(x, m)), "DESCRIPTION:" + icsText("IHCC series. Time on the page is Pakistan time (PKT). Details: https://handcricket-ihcc.github.io/series"), "END:VEVENT");
    });
    L.push("END:VCALENDAR"); return L.join("\r\n") + "\r\n";
  }
  function download(name, text) {
    var u = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" })), a = document.createElement("a");
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
  }
  function gcal(x, m) {
    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(matchTitle(x, m)) + "&dates=" + icsStamp(m.ms) + "/" + icsStamp(m.ms + HOURS * 3600000) + "&details=" + encodeURIComponent("IHCC series. https://handcricket-ihcc.github.io/series");
  }
  function status(m, now) { return now > m.ms + HOURS * 3600000 ? "Scheduled time has passed" : now >= m.ms ? "Under way or just started" : (new Date(m.ms).toDateString() === new Date(now).toDateString() ? "Today" : "Upcoming"); }
  function render(rows) {
    var box = $("srList"); box.textContent = "";
    if (!rows.length) { $("srMsg").textContent = "There is no upcoming series at the moment. When the General Secretary approves a series it appears here with every match, its time and a calendar button."; return; }
    $("srMsg").hidden = true;
    var now = Date.now();
    rows.forEach(function (x, n) {
      var list = matchList(x), cancelled = x.status === "cancelled";
      var sec = el("section", null, "srcard"); sec.setAttribute("aria-labelledby", "sr" + n);
      var h = el("h3", x.name + (cancelled ? " (cancelled)" : "")); h.id = "sr" + n; sec.appendChild(h);
      sec.appendChild(el("p", listText((x.boards || []).map(function (b) { return b.display; })) + (list.length ? ". " + list.length + (list.length === 1 ? " match" : " matches") + ", first on " + fmtDate(list[0].d) + "." : "."), "srsum"));
      if (cancelled) sec.appendChild(el("p", "This series is cancelled. Do not add it to your calendar.", "msg err"));
      if (list.length && !cancelled) {
        sec.appendChild(el("h4", "Matches"));
        var ol = el("ol", null, "srmatches");
        list.forEach(function (m) {
          var li = el("li"), st = status(m, now);
          li.appendChild(el("strong", m.f + " match " + m.n + " of " + m.of));
          li.appendChild(el("span", " " + st, "srtag"));
          var p1 = el("p", dayName(m.d) + " " + fmtDate(m.d) + ", " + fmtTime(m.t) + " PKT (Pakistan time)");
          li.appendChild(p1);
          var lt = localText(m.ms); if (lt) li.appendChild(el("p", "Your device time: " + lt));
          var act = el("p", null, "sract");
          var b1 = el("button", "Add to calendar"); b1.type = "button"; b1.setAttribute("aria-label", "Add to calendar: " + matchTitle(x, m) + ", " + fmtDate(m.d));
          b1.addEventListener("click", function () { download("ihcc-" + m.f.toLowerCase() + "-match-" + m.n + "-" + m.d + ".ics", ics(x, [m])); });
          var g = el("a", "Google Calendar"); g.href = gcal(x, m); g.target = "_blank"; g.rel = "noopener noreferrer"; g.setAttribute("aria-label", "Google Calendar, opens in a new tab: " + matchTitle(x, m) + ", " + fmtDate(m.d));
          act.appendChild(b1); act.appendChild(document.createTextNode(" ")); act.appendChild(g); li.appendChild(act); ol.appendChild(li);
        });
        sec.appendChild(ol);
        if (list.length > 1) { var all = el("button", "Add all " + list.length + " matches to calendar"); all.type = "button"; all.className = "go"; all.addEventListener("click", function () { download("ihcc-" + x.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".ics", ics(x, list)); }); sec.appendChild(el("p", null)).appendChild(all); }
      }
      sec.appendChild(el("h4", "Series details"));
      var ul = el("ul");
      line(ul, "Status", cancelled ? "Cancelled" : "Approved");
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
