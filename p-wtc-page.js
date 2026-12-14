(function () {
  "use strict";
  var el = window.IHCC.el;
  var API = window.IHCC.rpcUrl("public_wtc");
  var KEY = window.IHCC.KEY;
  var main = document.getElementById("main");
  var page = main.getAttribute("data-wtc");
  var box = document.getElementById("wtBox");
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function dateOnly(iso) { var a = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ""); return a ? (+a[3]) + " " + MONTHS[+a[2] - 1] + " " + a[1] : ""; }
  function pkt(t) { return new Date(t).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" }) + " PKT (Pakistan time)"; }
  function local(t) { try { return new Date(t).toLocaleString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" }); } catch (e) { return ""; } }
  function link(text, href) { var a = el("a", text); a.href = href; return a; }
  function resultText(m) {
    var w = m.winner === m.a ? m.a_display : m.b_display;
    var t = m.result === "win" ? w + " won" : m.result === "walkover" ? w + " won by walkover" : m.result === "tie" ? "Tied" : m.result === "draw" ? "Drawn" : "";
    return t;
  }
  function two(n) { return (n < 10 ? "0" : "") + n; }
  function icsStamp(ms) { var d = new Date(ms); return d.getUTCFullYear() + two(d.getUTCMonth() + 1) + two(d.getUTCDate()) + "T" + two(d.getUTCHours()) + two(d.getUTCMinutes()) + "00Z"; }
  function icsText(t) { return String(t).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n"); }
  function mTitle(m) { return "IHCC World Test Championship: " + m.a_display + " and " + m.b_display + ", Test " + m.no + " of 3"; }
  function icsOne(m) {
    var ms = new Date(m.ts).getTime();
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//IHCC//WTC//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT", "UID:wtc-" + m.id + "@ihcc", "DTSTAMP:" + icsStamp(Date.now()), "DTSTART:" + icsStamp(ms), "DTEND:" + icsStamp(ms + 2 * 3600000),
      "SUMMARY:" + icsText(mTitle(m)), "DESCRIPTION:" + icsText("IHCC World Test Championship. Time on the page is Pakistan time (PKT). https://handcricket-ihcc.github.io/wtc-upcoming"), "END:VEVENT", "END:VCALENDAR"].join("\r\n") + "\r\n";
  }
  function gcal(m) { var ms = new Date(m.ts).getTime(); return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(mTitle(m)) + "&dates=" + icsStamp(ms) + "/" + icsStamp(ms + 2 * 3600000) + "&details=" + encodeURIComponent("IHCC World Test Championship. https://handcricket-ihcc.github.io/wtc-upcoming"); }
  function download(name, text, type) {
    var u = URL.createObjectURL(new Blob([text], { type: type })), a = document.createElement("a");
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
  }
  function csv(rows) { return rows.map(function (r) { return r.map(function (v) { v = String(v == null ? "" : v); if (/^[=+@\t\r]/.test(v) || /^-[^0-9.]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(","); }).join("\r\n") + "\r\n"; }
  function csvButton(text, name, rowsFn) {
    var b = el("button", text); b.type = "button"; b.addEventListener("click", function () { download(name, "\ufeff" + csv(rowsFn()), "text/csv;charset=utf-8"); });
    var p = el("p", null, "sract"); p.appendChild(b); return p;
  }
  function matchLine(m) { return m.a_display + " and " + m.b_display + ", Test " + m.no + " of 3"; }

  var PAGES = [
    ["wtc", "World Test Championship home", "Short information about the championship and links to every page."],
    ["wtc-table", "Points table", "All 12 boards: rank, group, played, won, lost, drawn, tied and points."],
    ["wtc-upcoming", "Upcoming matches", "The Tests that are still to be played, with date and time."],
    ["wtc-results", "Completed matches", "Every Test that has a result."],
    ["wtc-series", "Series results", "The result of each pair of boards, for example 1 win, 1 win and 1 draw."],
    ["wtc-groups", "Groups", "Group A and Group B, and who plays whom."],
    ["wtc-rules", "Rules", "Points, tie-break, the final and how a series is arranged."]
  ];
  /* sticky sub-nav under the hero: every WTC page one tap away (a quick jump bar; the full page list stays at the bottom) */
  (function () {
    var hd = document.querySelector("header.hero"); if (!hd || document.getElementById("wtcSub")) return;
    hd.classList.add("compact");
    var short = { "wtc": "Overview", "wtc-table": "Table", "wtc-upcoming": "Fixtures", "wtc-results": "Results", "wtc-series": "Series", "wtc-groups": "Groups", "wtc-rules": "Rules" };
    var n = el("nav", null, "wtcsub"); n.id = "wtcSub"; n.setAttribute("aria-label", "World Test Championship sections");
    var ul = el("ul");
    PAGES.forEach(function (p) {
      var li = el("li"), a = link(short[p[0]], p[0]);
      if (p[0] === page) a.setAttribute("aria-current", "page");
      li.appendChild(a); ul.appendChild(li);
    });
    n.appendChild(ul); hd.parentNode.insertBefore(n, hd.nextSibling);
  }());
  function pageNav(current) {
    var n = el("nav"); n.setAttribute("aria-label", "World Test Championship pages");
    n.appendChild(el("h2", "World Test Championship pages"));
    var list = PAGES.filter(function (p) { return current !== "wtc" || p[0] !== "wtc"; });
    if (current === "wtc") n.appendChild(el("p", "There are " + list.length + " pages. The first one is the Points table. All of them: " + list.map(function (p) { return p[1]; }).join(", ") + "."));
    var ul = el("ul");
    list.forEach(function (p) {
      var li = el("li");
      if (p[0] === current) { li.appendChild(el("strong", p[1])); li.appendChild(document.createTextNode(" (this page)")); }
      else { li.appendChild(link(p[1], p[0])); li.appendChild(document.createTextNode(". " + p[2])); }
      ul.appendChild(li);
    });
    n.appendChild(ul); return n;
  }
  function backLink() { var p = el("p"); p.appendChild(link("Back to the World Test Championship home", "wtc")); return p; }
  function progress(j) { return j.done + " of " + j.expected_total + " Tests have a result."; }

  var SHORT = { AHCB: "Afghanistan", HCA: "Australia", BHCB: "Bangladesh", EWHCB: "England", BCHCI: "India", HCAN: "Nepal", NZHC: "New Zealand", PHCB: "Pakistan", HCSA: "South Africa", SLHC: "Sri Lanka", EHCB: "UAE", USAHC: "USA" };
  function shortName(r) { return SHORT[r.code] || r.join || r.display; }
  function anyPlayed(rows) { return rows.some(function (r) { return r.played > 0; }); }
  function rankedRows(rows) { var a = rows.slice(), any = anyPlayed(rows); if (any) a.sort(function (x, y) { return (x.rank - y.rank) || (shortName(x) < shortName(y) ? -1 : 1); }); return a; }
  function lineText(r, any) {
    var rk = any ? String(r.rank) + (r.shared ? ", shared" : "") : "No rank yet";
    return rk + ".. " + shortName(r) + ".. Group " + r.grp + ".. " + r.points + " points.. Played " + r.played + ", won " + r.won + ", lost " + r.lost + ", tied " + r.tied + ", drawn " + r.drawn + "..";
  }
  function seriesApproved(j) { return (j.pairs || []).filter(function (x) { return x.status && x.status !== "none" && x.status !== "proposed"; }).length; }
  function shareText(j) {
    var any = anyPlayed(j.table), L = ["IHCC World Test Championship.. Points Table..", "Tests played: " + j.done + " of " + j.expected_total + "..", "Series approved: " + seriesApproved(j) + " of " + (j.pairs || []).length + ".."];
    rankedRows(j.table).forEach(function (r) { L.push(lineText(r, any)); });
    return L.join("\n");
  }
  function lineList(j) {
    var d = el("div", null, "srlist"), any = anyPlayed(j.table); d.setAttribute("role", "group"); d.setAttribute("aria-label", "Points table in rank order, one line for each of the " + j.table.length + " boards");
    rankedRows(j.table).forEach(function (r) { d.appendChild(el("p", lineText(r, any))); });
    return d;
  }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
    var ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("aria-hidden", "true"); ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e2) {} ta.remove(); return ok;
  }
  function copyButton(j) {
    var p = el("p", null, "sract"), b = el("button", "Copy the points table as text"); b.type = "button"; window.IHCC.withIcon(b, "copy");
    var m = el("p"); m.setAttribute("role", "status"); m.tabIndex = -1; m.hidden = true;
    b.addEventListener("click", async function () { var ok = await copyText(shareText(j)); m.textContent = ok ? "Copied. You can paste it in WhatsApp now." : "Copying did not work on this phone. Please try again."; m.hidden = false; m.focus(); });
    p.appendChild(b); var w = el("div"); w.appendChild(p); w.appendChild(m); return w;
  }

  function tableEl(rows, all) {
    var t = el("table", null, "wttable");
    t.appendChild(el("caption", "World Test Championship points table, 12 boards"));
    var thead = el("thead"), hr = el("tr");
    ["Rank", "Board", "Group", "Played", "Won", "Lost", "Drawn", "Tied", "Points"].forEach(function (h) { var th = el("th", h); th.scope = "col"; hr.appendChild(th); });
    thead.appendChild(hr); t.appendChild(thead);
    var tb = el("tbody");
    var any = rows.some(function (r) { return r.played > 0; });
    rows.forEach(function (r) {
      var tr = el("tr"), rk = el("th", !any ? "Not ranked yet" : String(r.rank) + (r.shared ? " (shared)" : "")); rk.scope = "row"; tr.appendChild(rk);
      var bt = el("td", r.display); var fg = window.IHCC && window.IHCC.flag ? window.IHCC.flag(SHORT[r.code] || r.display) : null; if (fg) bt.insertBefore(fg, bt.firstChild); tr.appendChild(bt); tr.appendChild(el("td", r.grp));
      [r.played, r.won, r.lost, r.drawn, r.tied, r.points].forEach(function (v) { tr.appendChild(el("td", String(v))); });
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    return t;
  }


  /* "Road to the final" (14 Dec 2026, round 3), below the points table on the same page, under its own heading.
     One line for each board, in table order: points, Tests left, the most points it can still reach (6 for every Test
     left), and where it stands. Only the top two boards play the final, so:
     - "Qualified for the final" when at most one other board can still reach its points;
     - "Cannot reach the final" when two other boards already have more points than it can reach;
     - otherwise "Still in the race". Boards that could end level are never called qualified (a playoff would decide). */
  function roadToFinal(j) {
    var s = el("section"); s.setAttribute("aria-labelledby", "h-road"); var h = el("h2", "Road to the final"); h.id = "h-road"; s.appendChild(h);
    s.appendChild(el("p", "The top two boards of the points table play the final of 5 Tests. A win is worth 6 points, so the most a board can reach is its points now plus 6 for every Test it has left."));
    var count = {}; (j.pairs || []).forEach(function (p) { count[p.a_code] = (count[p.a_code] || 0) + 1; count[p.b_code] = (count[p.b_code] || 0) + 1; });
    var rows = rankedRows(j.table).map(function (r) {
      var total = count[r.code] ? count[r.code] * 3 : 15, left = Math.max(0, total - (r.played || 0));
      return { r: r, left: left, max: (r.points || 0) + 6 * left };
    });
    var ul = el("ul", null, "roadlist");
    rows.forEach(function (x) {
      var others = rows.filter(function (y) { return y !== x; }), st;
      if (j.all_done) st = (x.r.rank <= 2 && !x.r.final_line_tie) ? "Qualified for the final" : x.r.final_line_tie ? "Tied for a place in the final, a playoff Test decides it" : "Cannot reach the final";
      else if (others.filter(function (y) { return y.max >= x.r.points; }).length <= 1) st = "Qualified for the final";
      else if (others.filter(function (y) { return y.r.points > x.max; }).length >= 2) st = "Cannot reach the final";
      else st = "Still in the race";
      var li = el("li", shortName(x.r) + ": " + x.r.points + (x.r.points === 1 ? " point, " : " points, ") + x.left + (x.left === 1 ? " Test left, " : " Tests left, ") + "can reach " + x.max + " points. " + st + ".");
      li.className = st === "Qualified for the final" ? "road-in" : st === "Cannot reach the final" ? "road-out" : "road-race";
      ul.appendChild(li);
    });
    s.appendChild(ul);
    return s;
  }
  function renderHub(j) {
    var s = el("section"); s.setAttribute("aria-labelledby", "h-about"); var h = el("h2", "About the championship"); h.id = "h-about"; s.appendChild(h);
    s.appendChild(el("p", "The World Test Championship is played by 12 Member Boards in two groups of six. Every board plays 3 Tests against each of the other five boards of its own group, so 15 Tests for each board and 90 Tests in all. The cycle runs from " + dateOnly(j.config.start) + " to " + dateOnly(j.config.end) + ". The top two boards of the single points table play a final of 5 Tests."));
    s.appendChild(el("p", progress(j)));
    main.querySelector("#wtBox").appendChild(s);
    box.appendChild(window.IHCCCal.block("All IHCC matches in your calendar", "h2", "ihcc-wtc", "every World Test Championship match"));
    box.appendChild(pageNav("wtc"));
  }
  function renderTable(j) {
    box.appendChild(backLink());
    var s = el("section"); s.setAttribute("aria-labelledby", "h-pt"); var h = el("h2", "Points table"); h.id = "h-pt"; s.appendChild(h);
    s.appendChild(el("p", "Win 6 points, tie 3, draw 2, loss 0. Boards are ranked by points, then by Tests won, then by the points they took against each other if both are in the same group. Boards still equal share the rank. " + progress(j)));
    var tbl = tableEl(j.table, j.all_done); tbl.setAttribute("aria-hidden", "true");
    s.appendChild(el("p", window.IHCC.wtcLastUpdated(j), "lastupd")); /* round 4: when the table last changed */
    s.appendChild(lineList(j)); s.appendChild(tbl);
    s.appendChild(copyButton(j));
    /* 14 Dec 2026: Share sends only the link and one line, through the phone's own share sheet */
    s.appendChild(window.IHCC.shareButton("Share the WTC table", { title: "IHCC World Test Championship points table", text: "IHCC World Test Championship points table", url: window.IHCC.SITE + "wtc-table" }));
    s.appendChild(csvButton("Download the points table as CSV", "ihcc-wtc-points-table.csv", function () {
      var any = j.table.some(function (r) { return r.played > 0; });
      return [["Rank", "Board", "Group", "Played", "Won", "Lost", "Drawn", "Tied", "Points"]].concat(j.table.map(function (r) { return [any ? r.rank : "", r.display, r.grp, r.played, r.won, r.lost, r.drawn, r.tied, r.points]; }));
    }));
    /* round 4: Print or save as PDF (the official sheet: emblem, title, printed-on time, page numbers) */
    s.appendChild(window.IHCCPrint.button({ title: "World Test Championship points table" }));
    var tie = j.all_done ? j.table.filter(function (r) { return r.final_line_tie; }) : [];
    if (tie.length) s.appendChild(el("p", "Tied for a place in the final: " + tie.map(function (r) { return r.display; }).join(", ") + ". A playoff Test decides it."));
    box.appendChild(s); box.appendChild(roadToFinal(j)); box.appendChild(pageNav("wtc-table"));
  }
  /* "Show matches of" (14 Dec 2026, round 4) on the Fixtures and Results pages: All boards or one of the 12 boards.
     Choosing a board shows only its Tests; the status line under the box says how many, for example
     "Pakistan: 4 Tests shown." The board goes into the page address (?board=pakistan), so a filtered list can be shared.
     Focus stays on the box. No new page, menu item or tab. */
  function boardChoices(j) {
    return (j.table || []).map(function (r) { return { code: String(r.code || "").toUpperCase(), name: shortName(r), slug: window.IHCC.boardSlug(r.code) }; })
      .filter(function (b) { return b.slug; }).sort(function (a, b) { return a.name < b.name ? -1 : 1; });
  }
  function wantedBoard(choices) {
    var v = ""; try { v = (new URLSearchParams(location.search).get("board") || "").toLowerCase(); } catch (e) {}
    return choices.filter(function (b) { return b.slug === v || b.code.toLowerCase() === v; })[0] || null;
  }
  function renderMatches(j, done) {
    box.appendChild(backLink());
    var all = j.matches.filter(function (m) { return done ? !!m.result : !m.result; });
    all.sort(function (a, b) { return done ? new Date(b.ts) - new Date(a.ts) : new Date(a.ts) - new Date(b.ts); });
    var s = el("section"); s.setAttribute("aria-labelledby", "h-ml"); var h = el("h2", done ? "Completed matches" : "Upcoming matches"); h.id = "h-ml"; s.appendChild(h);
    s.appendChild(el("p", done ? "Every Test that has a result, the newest first." : "The approved Tests that are still to be played, the nearest first. Times are in Pakistan time (PKT) and in the time of your own device."));
    if (done) s.appendChild(el("p", window.IHCC.wtcLastUpdated(j), "lastupd"));
    var choices = boardChoices(j), pick = wantedBoard(choices);
    var fw = el("div", null, "wtfilter noprint"), lab = el("label", "Show matches of"), sel = el("select");
    lab.htmlFor = "wtFilter"; sel.id = "wtFilter";
    var o0 = el("option", "All boards"); o0.value = ""; sel.appendChild(o0);
    choices.forEach(function (b) { var o = el("option", b.name); o.value = b.slug; sel.appendChild(o); });
    sel.value = pick ? pick.slug : "";
    var st = el("p", null, "wtfilter-st"); st.id = "wtFilterSt"; st.setAttribute("role", "status"); st.setAttribute("aria-live", "polite");
    fw.appendChild(lab); fw.appendChild(sel); fw.appendChild(st); s.appendChild(fw);
    var listBox = el("div"); s.appendChild(listBox);
    var shown = all;
    function current() { var v = sel.value; return choices.filter(function (b) { return b.slug === v; })[0] || null; }
    function draw(announce) {
      var b = current();
      shown = b ? all.filter(function (m) { return String(m.a_code || "").toUpperCase() === b.code || String(m.b_code || "").toUpperCase() === b.code; }) : all;
      listBox.textContent = "";
      var t = (b ? b.name : "All boards") + ": " + shown.length + (shown.length === 1 ? " Test shown." : " Tests shown.");
      if (announce) { st.textContent = ""; setTimeout(function () { st.textContent = t; }, 60); } else st.textContent = t;
      if (!shown.length) listBox.appendChild(el("p", b ? (done ? "No Test of " + b.name + " has a result yet." : "No Test of " + b.name + " is scheduled now.") : (done ? "No Test has a result yet." : "No Test is scheduled now. A series appears here after the Deputy Chairman approves it.")));
      var ol = el("ol", null, "wtlist");
      shown.forEach(function (m) {
        var li = el("li"); li.appendChild(el("strong", matchLine(m)));
        if (m.series_name) li.appendChild(el("p", "Series: " + m.series_name + " (Group " + m.grp + ")"));
        li.appendChild(el("p", pkt(m.ts))); var lt = local(m.ts); if (lt && !done) li.appendChild(el("p", "Your device time: " + lt));
        if (done) li.appendChild(el("p", "Result: " + resultText(m)));
        else {
          var act = el("p", null, "sract");
          var b1 = el("button", "Add to calendar"); b1.type = "button"; b1.setAttribute("aria-label", "Add to calendar: " + matchLine(m));
          b1.addEventListener("click", function () { download("ihcc-wtc-test-" + m.no + "-" + m.id.slice(0, 6) + ".ics", icsOne(m), "text/calendar;charset=utf-8"); });
          var g = el("a", "Google Calendar"); g.href = gcal(m); g.target = "_blank"; g.rel = "noopener noreferrer"; g.setAttribute("aria-label", "Google Calendar, opens in a new tab: " + matchLine(m));
          act.appendChild(b1); act.appendChild(document.createTextNode(" ")); act.appendChild(g); li.appendChild(act);
        }
        ol.appendChild(li);
      });
      if (shown.length) listBox.appendChild(ol);
    }
    sel.addEventListener("change", function () {
      var b = current();
      try { var u = new URL(location.href); if (b) u.searchParams.set("board", b.slug); else u.searchParams.delete("board"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); } catch (e) {}
      draw(true);
    });
    draw(false);
    if (!done) s.appendChild(window.IHCCCal.block("All IHCC matches in your calendar", "h3", "ihcc-wtc", "every World Test Championship match"));
    if (done && all.length) {
      s.appendChild(csvButton("Download the results as CSV", "ihcc-wtc-results.csv", function () {
        return [["Group", "Series", "Test", "Board A", "Board B", "Date and time (PKT)", "Result"]].concat(shown.map(function (m) { return [m.grp, m.series_name || "", m.no, m.a_display, m.b_display, new Date(m.ts).toLocaleString("en-GB", { timeZone: "Asia/Karachi" }), resultText(m)]; }));
      }));
      /* round 4: Print or save as PDF (the list as it is shown, with the chosen board) */
      s.appendChild(window.IHCCPrint.button({ title: function () { var b = current(); return "World Test Championship: completed matches" + (b ? " of " + b.name : ""); } }));
    }
    box.appendChild(s); box.appendChild(pageNav(done ? "wtc-results" : "wtc-upcoming"));
  }
  function renderSeries(j) {
    box.appendChild(backLink());
    ["A", "B"].forEach(function (g) {
      var s = el("section"); s.setAttribute("aria-labelledby", "h-g" + g); var h = el("h2", "Group " + g + " series"); h.id = "h-g" + g; s.appendChild(h);
      var ul = el("ul", null, "wtlist");
      j.pairs.filter(function (p) { return p.grp === g; }).forEach(function (p) {
        var ms = j.matches.filter(function (m) { return m.a === p.a && m.b === p.b; });
        var aw = 0, bw = 0, dr = 0, play = 0;
        ms.forEach(function (m) { if (!m.result) return; play++; if (m.result === "win" || m.result === "walkover") { if (m.winner === p.a) aw++; else bw++; } else dr++; });
        var t;
        if (p.status === "none") t = "Not scheduled yet.";
        else if (p.status === "proposed") t = "A series is proposed and waiting for approval.";
        else if (!play) t = "Approved. No Test has a result yet. " + ms.length + " Tests scheduled.";
        else t = p.a_display + " won " + aw + ", " + p.b_display + " won " + bw + ", tied or drawn " + dr + ". " + play + " of 3 Tests played" + (play === 3 ? (aw > bw ? ". " + p.a_display + " won the series." : bw > aw ? ". " + p.b_display + " won the series." : ". The series is level.") : ".");
        var li = el("li"); li.appendChild(el("strong", p.a_display + " and " + p.b_display)); li.appendChild(el("p", t)); ul.appendChild(li);
      });
      s.appendChild(ul); box.appendChild(s);
    });
    box.appendChild(pageNav("wtc-series"));
  }
  function renderGroups(j) {
    box.appendChild(backLink());
    ["A", "B"].forEach(function (g) {
      var s = el("section"); s.setAttribute("aria-labelledby", "h-gr" + g); var h = el("h2", "Group " + g); h.id = "h-gr" + g; s.appendChild(h);
      var ul = el("ul"); j.table.filter(function (r) { return r.grp === g; }).sort(function (a, b) { return a.display < b.display ? -1 : 1; }).forEach(function (r) { ul.appendChild(el("li", r.display)); });
      s.appendChild(ul); s.appendChild(el("p", "Each board plays 3 Tests against each of the other five boards of Group " + g + "."));
      box.appendChild(s);
    });
    var n = el("p", "The groups are equal and are not based on the strength of the boards. At the next cycle the groups may be drawn again by ranking. A board that joins during a cycle plays from the next cycle."); box.appendChild(n);
    box.appendChild(pageNav("wtc-groups"));
  }
  function renderRules(j) {
    box.appendChild(backLink());
    function sec(id, title, lines) {
      var s = el("section"); s.setAttribute("aria-labelledby", id); var h = el("h2", title); h.id = id; s.appendChild(h);
      var ul = el("ul"); lines.forEach(function (l) { ul.appendChild(el("li", l)); }); s.appendChild(ul); box.appendChild(s);
    }
    sec("r1", "The Test and the points", ["A Test is 50 overs with 4 innings. Declaration and follow-on are allowed, so a Test can be won, lost, tied or drawn.", "Win 6 points. Tie 3 points each. Draw 2 points each. Loss 0 points. Runs and run rate are not used."]);
    sec("r2", "Ranking and tie-break", ["One points table for all 12 boards.", "Equal points: the board with more Test wins is higher.", "Still equal: if both boards are in the same group, the points they took against each other decide.", "Still equal for a place in the final: one playoff Test is played. If it is drawn or tied, a super over decides.", "Other equal boards share the rank."]);
    sec("r3", "How a series is arranged", ["The Team Director or the Deputy Director of a board proposes a series of exactly 3 Tests to a board of its own group. All three Tests must be inside 21 days.", "The other board accepts. Then the Deputy Chairman approves or refuses.", "A pair of boards plays one series only. A board can play only one series at a time.", "The first Test must be at least three days away when the proposal is sent. If the other board does not accept in 7 days, or the Deputy Chairman does not decide two days before the first Test, the proposal ends."]);
    sec("r4", "Results", ["The Deputy Chairman enters the result after the match. The table changes at once.", "The Directors and Deputy Directors of both boards get an email. They have 48 hours to say the result is wrong, with a note. The Deputy Chairman decides. After 48 hours the result is locked and only the Core Committee can change it, with a reason.", "A board that drops out or is disqualified keeps its earlier results. Its remaining opponents get a walkover win of 6 points for each unplayed Test."]);
    sec("r5", "The cycle and the final", ["The cycle runs from " + dateOnly(j.config.start) + " to " + dateOnly(j.config.end) + ". Any Test not played by then is scheduled by the Core Committee in October and is compulsory.", "The top two boards play a final of 5 Tests, in October or November. How a tie in the final is settled is decided at that time."]);
    var p = el("p", "The full text is in the "); p.appendChild(link("Rule Book", "rulebook")); p.appendChild(document.createTextNode(" and the ")); p.appendChild(link("Constitution", "constitution")); p.appendChild(document.createTextNode(".")); box.appendChild(p);
    box.appendChild(pageNav("wtc-rules"));
  }
  function render(j) {
    if (!j || !Array.isArray(j.table)) return false;
    box.textContent = "";
    if (page === "hub") renderHub(j);
    else if (page === "table") renderTable(j);
    else if (page === "upcoming") renderMatches(j, false);
    else if (page === "results") renderMatches(j, true);
    else if (page === "series") renderSeries(j);
    else if (page === "groups") renderGroups(j);
    else renderRules(j);
  }
  window.IHCCLoad.run({
    box: document.getElementById("wtMsg"),
    loading: "Loading the World Test Championship.",
    skeleton: { kind: "lines", rows: page === "table" ? 12 : 6 },
    failed: "The World Test Championship could not be loaded.",
    what: "loading the World Test Championship",
    load: window.IHCCLoad.rpc(API, KEY, {}),
    done: function (j) { return render(j); }
  });
})();
