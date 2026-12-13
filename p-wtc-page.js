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
  function csv(rows) { return rows.map(function (r) { return r.map(function (v) { v = String(v == null ? "" : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(","); }).join("\r\n") + "\r\n"; }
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
  var sentence = window.IHCC.sentence, rowItem = window.IHCC.rowItem;
  /* the spoken line of one board: every fact is its own sentence (IHCC.sentence), same order as the table */
  function rowSay(r, any) {
    var parts = [];
    if (any) parts.push(String(r.rank) + (r.shared ? ", shared" : ""));
    parts.push(shortName(r), "Group " + r.grp, r.points + " points");
    if (r.played > 0) parts.push("Played " + r.played + ", won " + r.won + ", lost " + r.lost + ", drawn " + r.drawn + ", tied " + r.tied);
    else parts.push("No Test played yet");
    if (any && r.rank <= 2) parts.push("In the final places");
    return sentence(parts);
  }
  /* text for WhatsApp: Moosa keeps the double dots here on purpose (share-text) */
  function lineText(r, any) { /* share-text */
    var rk = any ? String(r.rank) + (r.shared ? ", shared" : "") : "No rank yet";
    return rk + ".. " + shortName(r) + ".. Group " + r.grp + ".. " + r.points + " points.. Played " + r.played + ", won " + r.won + ", lost " + r.lost + ", drawn " + r.drawn + ", tied " + r.tied + ".."; /* share-text */
  }
  function seriesApproved(j) { return (j.pairs || []).filter(function (x) { return x.status && x.status !== "none" && x.status !== "proposed"; }).length; }
  function shareText(j) {
    var any = anyPlayed(j.table), L = ["IHCC World Test Championship.. Points Table..", "Tests played: " + j.done + " of " + j.expected_total + "..", "Series approved: " + seriesApproved(j) + " of " + (j.pairs || []).length + ".."]; /* share-text */
    rankedRows(j.table).forEach(function (r) { L.push(lineText(r, any)); });
    return L.join("\n");
  }
  function flagImg(r) {
    var f = String(SHORT[r.code] || "").toLowerCase().replace(/ /g, "-"); if (!f) return null;
    var i = document.createElement("img"); i.className = "fl"; i.src = "flags/" + f + ".svg"; i.alt = ""; i.width = 28; i.height = 21; return i;
  }
  /* the points table as a list: one row, one swipe (rows.css) */
  function standings(j) {
    var any = anyPlayed(j.table), rows = rankedRows(j.table), w = el("div");
    var cap = el("p", any ? "Points table: " + rows.length + " boards in rank order. The top two play the final." : "Points table: " + rows.length + " boards. No Test has a result yet, so no board has a rank.", "rcap"); cap.id = "pt-cap"; w.appendChild(cap);
    var head = el("div", null, "rhead"); head.setAttribute("aria-hidden", "true");
    ["#", "Board", "Grp", "P", "W", "L", "D", "T", "Pts"].forEach(function (h, i) { head.appendChild(el("span", h, "c c-" + ["pos", "board", "grp", "p", "w", "l", "d", "t", "pts"][i])); });
    w.appendChild(head);
    var ol = el("ol", null, "rlist rtab"); ol.setAttribute("role", "list"); ol.setAttribute("aria-labelledby", "pt-cap");
    rows.forEach(function (r, i) {
      var fin = any && r.rank <= 2, next = rows[i + 1], nm = el("span"), fl = flagImg(r);
      if (fl) { nm.appendChild(fl); nm.appendChild(document.createTextNode(" ")); } nm.appendChild(document.createTextNode(shortName(r)));
      ol.appendChild(rowItem({
        say: rowSay(r, any),
        cls: (any && i === 0 ? "is-lead " : "") + (fin ? "is-final " : "") + (fin && (!next || next.rank > 2) ? "is-cut" : ""),
        cells: [["c-pos", any ? r.rank : "-"], ["c-board", nm], ["c-grp", r.grp], ["c-p", r.played], ["c-w", r.won], ["c-l", r.lost], ["c-d", r.drawn], ["c-t", r.tied], ["c-pts", r.points]]
      }));
    });
    w.appendChild(ol); return w;
  }
  /* "Data table view": the real table with column headings, off by default; the choice is remembered */
  var VIEW_KEY = "ihcc-wtc-table-view";
  function wantsTable() { try { return localStorage.getItem(VIEW_KEY) === "table"; } catch (e) { return false; } }
  function viewSwitch(j, holder) {
    var p = el("p", null, "sract"), b = el("button", "Data table view"); b.type = "button";
    var note = el("p", null, "rnote"); note.setAttribute("role", "status");
    var on = wantsTable();
    function draw(announce) {
      holder.textContent = ""; holder.appendChild(on ? tableEl(rankedRows(j.table), j.all_done) : standings(j));
      b.setAttribute("aria-pressed", on ? "true" : "false");
      if (announce) note.textContent = on ? "Showing the table with column headings." : "Showing the list, one line for each board.";
    }
    b.addEventListener("click", function () { on = !on; try { localStorage.setItem(VIEW_KEY, on ? "table" : "rows"); } catch (e) {} draw(true); });
    p.appendChild(b); draw(false);
    var d = el("div"); d.appendChild(p); d.appendChild(note); return d;
  }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
    var ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("aria-hidden", "true"); ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e2) {} ta.remove(); return ok;
  }
  function copyButton(j) {
    var p = el("p", null, "sract"), b = el("button", "Copy the points table as text"); b.type = "button";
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
      tr.appendChild(el("td", r.display)); tr.appendChild(el("td", r.grp));
      [r.played, r.won, r.lost, r.drawn, r.tied, r.points].forEach(function (v) { tr.appendChild(el("td", String(v))); });
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    return t;
  }

  function renderHub(j) {
    var s = el("section"); s.setAttribute("aria-labelledby", "h-about"); var h = el("h2", "About the championship"); h.id = "h-about"; s.appendChild(h);
    s.appendChild(el("p", "The World Test Championship is played by 12 Member Boards in two groups of six. Every board plays 3 Tests against each of the other five boards of its own group, so 15 Tests for each board and 90 Tests in all. The cycle runs from " + dateOnly(j.config.start) + " to " + dateOnly(j.config.end) + ". The top two boards of the single points table play a final of 5 Tests."));
    s.appendChild(el("p", progress(j)));
    main.querySelector("#wtBox").appendChild(s);
    box.appendChild(pageNav("wtc"));
  }
  function renderTable(j) {
    box.appendChild(backLink());
    var s = el("section"); s.setAttribute("aria-labelledby", "h-pt"); var h = el("h2", "Points table"); h.id = "h-pt"; s.appendChild(h);
    s.appendChild(el("p", "Win 6 points, tie 3, draw 2, loss 0. Boards are ranked by points, then by Tests won, then by the points they took against each other if both are in the same group. Boards still equal share the rank. " + progress(j)));
    var holder = el("div"); s.appendChild(viewSwitch(j, holder)); s.appendChild(holder);
    s.appendChild(copyButton(j));
    s.appendChild(csvButton("Download the points table as CSV", "ihcc-wtc-points-table.csv", function () {
      var any = j.table.some(function (r) { return r.played > 0; });
      return [["Rank", "Board", "Group", "Played", "Won", "Lost", "Drawn", "Tied", "Points"]].concat(j.table.map(function (r) { return [any ? r.rank : "", r.display, r.grp, r.played, r.won, r.lost, r.drawn, r.tied, r.points]; }));
    }));
    var tie = j.all_done ? j.table.filter(function (r) { return r.final_line_tie; }) : [];
    if (tie.length) s.appendChild(el("p", "Tied for a place in the final: " + tie.map(function (r) { return r.display; }).join(", ") + ". A playoff Test decides it."));
    box.appendChild(s); box.appendChild(pageNav("wtc-table"));
  }
  function renderMatches(j, done) {
    box.appendChild(backLink());
    var list = j.matches.filter(function (m) { return done ? !!m.result : !m.result; });
    list.sort(function (a, b) { return done ? new Date(b.ts) - new Date(a.ts) : new Date(a.ts) - new Date(b.ts); });
    var s = el("section"); s.setAttribute("aria-labelledby", "h-ml"); var h = el("h2", done ? "Completed matches" : "Upcoming matches"); h.id = "h-ml"; s.appendChild(h);
    s.appendChild(el("p", done ? "Every Test that has a result, the newest first." : "The approved Tests that are still to be played, the nearest first. Times are in Pakistan time (PKT) and in the time of your own device."));
    if (!list.length) s.appendChild(el("p", done ? "No Test has a result yet." : "No Test is scheduled now. A series appears here after the Deputy Chairman approves it."));
    var ol = el("ol", null, "rlist wtrows"); ol.setAttribute("role", "list");
    list.forEach(function (m) {
      var parts = [matchLine(m)];
      if (m.series_name) parts.push("Series " + m.series_name + ", Group " + m.grp);
      parts.push(pkt(m.ts)); var lt = local(m.ts); if (lt && !done) parts.push("Your device time " + lt);
      if (done) parts.push("Result " + resultText(m));
      var cells = [["mt", matchLine(m)]]; if (m.series_name) cells.push(["ms", m.series_name + " (Group " + m.grp + ")"]);
      cells.push(["mw", pkt(m.ts)]); if (lt && !done) cells.push(["ml", "Your device time: " + lt]); if (done) cells.push(["mr", "Result: " + resultText(m)]);
      var acts = [];
      if (!done) {
        var b1 = el("button", "Add to calendar"); b1.type = "button"; b1.setAttribute("aria-label", "Add to calendar: " + matchLine(m));
        b1.addEventListener("click", function () { download("ihcc-wtc-test-" + m.no + "-" + m.id.slice(0, 6) + ".ics", icsOne(m), "text/calendar;charset=utf-8"); });
        var g = el("a", "Google Calendar"); g.href = gcal(m); g.target = "_blank"; g.rel = "noopener noreferrer"; g.setAttribute("aria-label", "Google Calendar, opens in a new tab: " + matchLine(m));
        acts = [b1, g];
      }
      ol.appendChild(rowItem({ say: sentence(parts), cells: cells, actions: acts, cls: "mrow" }));
    });
    s.appendChild(ol);
    if (done && list.length) s.appendChild(csvButton("Download the results as CSV", "ihcc-wtc-results.csv", function () {
      return [["Group", "Series", "Test", "Board A", "Board B", "Date and time (PKT)", "Result"]].concat(list.map(function (m) { return [m.grp, m.series_name || "", m.no, m.a_display, m.b_display, new Date(m.ts).toLocaleString("en-GB", { timeZone: "Asia/Karachi" }), resultText(m)]; }));
    }));
    box.appendChild(s); box.appendChild(pageNav(done ? "wtc-results" : "wtc-upcoming"));
  }
  function renderSeries(j) {
    box.appendChild(backLink());
    ["A", "B"].forEach(function (g) {
      var s = el("section"); s.setAttribute("aria-labelledby", "h-g" + g); var h = el("h2", "Group " + g + " series"); h.id = "h-g" + g; s.appendChild(h);
      var ul = el("ul", null, "rlist wtrows"); ul.setAttribute("role", "list");
      j.pairs.filter(function (p) { return p.grp === g; }).forEach(function (p) {
        var ms = j.matches.filter(function (m) { return m.a === p.a && m.b === p.b; });
        var aw = 0, bw = 0, dr = 0, play = 0;
        ms.forEach(function (m) { if (!m.result) return; play++; if (m.result === "win" || m.result === "walkover") { if (m.winner === p.a) aw++; else bw++; } else dr++; });
        var t;
        if (p.status === "none") t = "Not scheduled yet.";
        else if (p.status === "proposed") t = "A series is proposed and waiting for approval.";
        else if (!play) t = "Approved. No Test has a result yet. " + ms.length + " Tests scheduled.";
        else t = p.a_display + " won " + aw + ", " + p.b_display + " won " + bw + ", tied or drawn " + dr + ". " + play + " of 3 Tests played" + (play === 3 ? (aw > bw ? ". " + p.a_display + " won the series." : bw > aw ? ". " + p.b_display + " won the series." : ". The series is level.") : ".");
        ul.appendChild(rowItem({ say: sentence([p.a_display + " and " + p.b_display, t]), cells: [["mt", p.a_display + " and " + p.b_display], ["mr", t]], cls: "mrow" }));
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
    failed: "The World Test Championship could not be loaded.",
    what: "loading the World Test Championship",
    load: window.IHCCLoad.rpc(API, KEY, {}),
    done: function (j) { return render(j); }
  });
})();
