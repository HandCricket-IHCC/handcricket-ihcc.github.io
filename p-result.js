(function () {
  var API = window.IHCC.rpcUrl("public_turnout");
  var KEY = window.IHCC.KEY;
  var BOARDS = {"New Zealand Hand Cricket Board":"New Zealand Hand Cricket","England Hand Cricket Board":"England and Wales Hand Cricket Board","Australia Hand Cricket Board":"Hand Cricket Australia","Sri Lanka Hand Cricket Board":"Sri Lanka Hand Cricket","South Africa Hand Cricket Board":"Hand Cricket South Africa","UAE Hand Cricket Board":"Emirates Hand Cricket Board","USA Hand Cricket Board":"USA Hand Cricket","Nepal Hand Cricket Board":"Hand Cricket Association of Nepal","India Hand Cricket Board":"Board of Control for Hand Cricket in India"};
  var main = document.getElementById("rmain"), sub = document.getElementById("rsub"), body = document.getElementById("rbody");
  if (!main) return;
  function mk(tag, text, cls) { var n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; }
  function bn(b) { return BOARDS[b] || b; }
  /* visual only: a gold winner card and a vote bar; the sentence stays exactly as it was */
  function wli(li) { li.className = "wcard"; return li; }
  function bar(li, pct, win) { li.className = "vrow" + (win ? " vwin" : ""); var b = mk("span", null, "vbar"); b.setAttribute("aria-hidden", "true"); var f = mk("i"); f.style.width = Math.max(0, Math.min(100, Number(pct) || 0)) + "%"; b.appendChild(f); li.appendChild(b); return li; }
  function section(title) { var s = mk("section"); s.appendChild(mk("h2", title)); body.appendChild(s); return s; }
  function render(t) {
    if (!t || t.stage !== "closed" || !t.seats) {
      main.textContent = "The result is not published yet.";
      sub.textContent = t && t.stage === "voting" ? "Voting is open. The result is published after the voting closes." : "";
      return;
    }
    main.textContent = t.title + ". " + t.voted + " of " + t.total + " voting members voted.";
    sub.textContent = "Voting was held on Sunday 15 November 2026, from 6:00 AM to 6:00 PM, Pakistan time.";
    while (body.firstChild) body.removeChild(body.firstChild);

    var s1 = section("Election figures");
    var f = mk("ul", null, "plain");
    [
      "Voting members on the list: " + t.total + ".",
      "Votes needed for the election to be valid: " + t.needed + " or more.",
      "Members who voted: " + t.voted + " (" + t.percent + " percent).",
      "Members who did not vote: " + t.not_voted + " (" + t.not_voted_percent + " percent).",
      "Valid votes: " + t.voted + ". Cancelled votes: 0.",
      t.ok ? "The turnout is enough. The election is valid." : "The turnout is not enough."
    ].forEach(function (x) { f.appendChild(mk("li", x)); });
    s1.appendChild(f);

    var s2 = section("Elected");
    var w = mk("ul", null, "plain");
    t.seats.forEach(function (s) {
      var c = s.candidates.filter(function (x) { return x.winner; })[0];
      if (c) w.appendChild(wli(mk("li", s.seat + ": " + c.display_name + ", real name " + c.real_name + ", " + bn(c.board) + ", " + c.votes + " votes.")));
      else if (s.unopposed && s.candidates[0]) w.appendChild(mk("li", s.seat + ", elected without a contest: " + s.candidates[0].display_name + ", real name " + s.candidates[0].real_name + "."));
      else w.appendChild(mk("li", s.seat + ": the votes are equal. The tie rule of Constitution clause 16.15 applies."));
    });
    s2.appendChild(w);

    t.seats.forEach(function (s) {
      var sc = section(s.seat);
      sc.appendChild(mk("p", "Valid votes: " + s.valid_votes + ".", "small"));
      var ul = mk("ul", null, "plain");
      s.candidates.forEach(function (c, i) {
        ul.appendChild(bar(mk("li", (i + 1) + ". " + c.display_name + ", real name " + c.real_name + ", " + bn(c.board) + ". " + c.votes + " votes, " + c.percent_of_all + " percent of all " + t.total + " members, " + c.percent_of_votes + " percent of the votes cast." + (c.winner ? " Winner." : "")), c.percent_of_votes, c.winner));
      });
      sc.appendChild(ul);
    });

    if (t.boards && t.boards.length) {
      var sb = section("Turnout by board");
      sb.appendChild(mk("p", "If fewer than 7 of the 12 voting members of a board voted, the Director of that board cannot vote in the election of the CEO, CFO and Women's Director (Constitution clause 16.17). Only counts are shown.", "small"));
      var bl = mk("ul", null, "plain");
      t.boards.forEach(function (b) {
        bl.appendChild(mk("li", bn(b.board) + ": " + b.voted + " of " + b.total + " voted. " + (b.ok ? "Director can vote." : "Director cannot vote in the CEO, CFO and Women's Director election.")));
      });
      sb.appendChild(bl);
    }
    document.getElementById("rclaimsec").hidden = false;

    var vs = document.getElementById("rvotersec"), vb = document.getElementById("rvbody");
    if (t.voters && t.voters.length) {
      document.getElementById("rvnote").textContent = t.voters.length + " members voted. Only the names are shown. How each member voted is never published.";
      while (vb.firstChild) vb.removeChild(vb.firstChild);
      var groups = {}, order = [];
      t.voters.forEach(function (v) { if (!groups[v.board]) { groups[v.board] = []; order.push(v.board); } groups[v.board].push(v); });
      order.sort(function (a, b) { return bn(a).localeCompare(bn(b)); });
      var blocks = [], jump = mk("ul", null, "plain");
      order.forEach(function (b, i) {
        var h = mk("h3", bn(b) + ", " + groups[b].length + " voted"); h.id = "vb-" + (i + 1); h.tabIndex = -1;
        vb.appendChild(h);
        var ul = mk("ul", null, "plain"), items = [];
        groups[b].forEach(function (v) { var li = mk("li", v.display_name + ", real name " + v.real_name + ", " + bn(b) + "."); ul.appendChild(li); items.push(li); });
        vb.appendChild(ul);
        blocks.push({ h: h, ul: ul, items: items });
        var jl = mk("li"), a = mk("a", bn(b) + ", " + groups[b].length + " voted"); a.href = "#vb-" + (i + 1); jl.appendChild(a); jump.appendChild(jl);
      });
      var ctl = mk("div"), jn = mk("nav"); jn.setAttribute("aria-label", "Jump to a board");
      jn.appendChild(mk("h3", "Jump to a board")); jn.appendChild(jump);
      var form = mk("form", null, "sform"); form.setAttribute("role", "search");
      var wrap = mk("div"), lab = mk("label", "Search the names"); lab.setAttribute("for", "rvsearch");
      var inp = mk("input"); inp.type = "text"; inp.id = "rvsearch"; inp.autocomplete = "off"; inp.setAttribute("aria-describedby", "rvstat");
      wrap.appendChild(lab); wrap.appendChild(inp); form.appendChild(wrap);
      var stat = mk("p", "", "field-hint"); stat.id = "rvstat"; stat.setAttribute("role", "status"); stat.setAttribute("aria-live", "polite");
      form.addEventListener("submit", function (e) { e.preventDefault(); });
      inp.addEventListener("input", function () {
        var q = inp.value.trim().toLowerCase(), n = 0;
        blocks.forEach(function (bk) {
          var any = false;
          bk.items.forEach(function (li) { var m = !q || li.textContent.toLowerCase().indexOf(q) !== -1; li.hidden = !m; if (m) { any = true; n++; } });
          bk.h.hidden = !any; bk.ul.hidden = !any;
        });
        stat.textContent = q ? (n === 1 ? "1 name matches." : n + " names match.") : "";
      });
      ctl.appendChild(jn); ctl.appendChild(form); ctl.appendChild(stat);
      vs.insertBefore(ctl, vb);
      vs.hidden = false;
    }
  }
  window.IHCCLoad.run({
    box: main,
    loading: "Loading the result.",
    failed: "The result could not be loaded.",
    what: "loading the result",
    load: window.IHCCLoad.rpc(API, KEY),
    done: function (t) { sub.textContent = ""; render(t); }
  });
})();
