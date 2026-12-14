(function () {
  "use strict";
  var errText = window.IHCC.errText;
  var URL_ = window.IHCC.URL;
  var KEY = window.IHCC.KEY;
  var CH_WA = /^https:\/\/(www\.)?whatsapp\.com\/channel\/[A-Za-z0-9_-]{10,80}\/?$/;
  var CH_YT = /^https:\/\/(www\.|m\.)?youtube\.com\/(@[A-Za-z0-9._-]{3,60}|channel\/UC[A-Za-z0-9_-]{22}|c\/[A-Za-z0-9._-]{2,60})\/?$/;
  var ROLE_NAME = { director: "Team Director", deputy: "Deputy Director", media: "Media Manager" };
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function say(box, text, isErr) { box.hidden = false; box.className = "msg" + (isErr ? " err" : ""); box.textContent = text; box.focus(); }
  var params = new URLSearchParams(location.search);
  var stored = ""; try { stored = sessionStorage.getItem("ihcc_board") || ""; } catch (e) {}
  var code = (params.get("board") || stored || "").trim();
  if (params.get("board")) { try { sessionStorage.setItem("ihcc_board", code); } catch (e) {} }

  var sb = window.IHCC.sb();
  var data = null;
  var FMT = "t20", FMT_NAME = { t20: "T20", odi: "ODI", test: "Test" };
  // squad in the order of the chosen format: Captain first, Vice Captain second, the rest in squad order (numbers 1 to 12 stay the same 12 players)
  function fmtOrder() {
    var v = data.squad.filter(function (p) { return p.position <= 12; }), o = data.squad.filter(function (p) { return p.position > 12; });
    function rank(p) { var c = p.caps && p.caps[FMT]; return c === "captain" ? 0 : c === "vice" ? 1 : 2; }
    v = v.slice().sort(function (a, b) { return rank(a) - rank(b) || a.position - b.position; });
    var out = [], i = 0; v.forEach(function (p) { i++; out.push({ n: i, p: p }); }); o.forEach(function (p) { out.push({ n: p.position, p: p }); });
    return out;
  }

  function status(text, isErr) { var s = $("status"); s.hidden = false; s.className = "msg" + (isErr ? " err" : ""); s.textContent = text; }

  function renderSquad() {
    var ol = $("teamList"), ol2 = $("squadList"); ol.textContent = ""; ol2.textContent = "";
    var fn = FMT_NAME[FMT];
    $("fmtNote").textContent = fn + " squad. The " + fn + " Captain and Vice Captain are listed first.";
    fmtOrder().forEach(function (x) {
      var p = x.p, cp = p.caps && p.caps[FMT];
      var li = el("li"); li.appendChild(el("span", "n", String(x.n))).setAttribute("aria-hidden", "true"); li.appendChild(document.createTextNode(" "));
      var names = el("span", "names"); names.appendChild(el("span", "dn", p.display_name)); names.appendChild(document.createTextNode(".. ")); names.appendChild(el("br")); names.appendChild(el("span", "rn", "Real name: " + p.real_name)); li.appendChild(names);
      var label = x.n + ", Display name, " + p.display_name + ". Real name, " + p.real_name;
      if (cp === "captain") { li.appendChild(document.createTextNode(".. ")); li.appendChild(el("span", "tag", "Captain")); label += ".. Captain"; }
      if (cp === "vice") { li.appendChild(document.createTextNode(".. ")); li.appendChild(el("span", "tag", "Vice Captain")); label += ".. Vice Captain"; }
      if (p.role) { li.appendChild(document.createTextNode(".. ")); li.appendChild(el("span", "tag", ROLE_NAME[p.role])); label += ".. " + ROLE_NAME[p.role]; }
      li.value = x.n; li.setAttribute("aria-label", label); li.setAttribute("data-pos", String(p.position)); li.setAttribute("data-dn", String(p.display_name || "").toLowerCase()); (p.position <= 12 ? ol : ol2).appendChild(li);
    });
    ol2.start = 13; $("squadBox").hidden = !ol2.firstChild;
  }

  function render() {
    window.__boardData = data;
    document.title = data.board + " - IHCC";
    $("boardTitle").textContent = data.board; (function () { var bc = window.IHCC.boardColour(data.board), h = document.querySelector("header.hero"); if (bc && h) h.style.setProperty("--bc", bc); var f = window.IHCC.flag(data.board), cl = $("codeLine"); if (f && cl && !cl.querySelector("img")) cl.insertBefore(f, cl.firstChild); }());
    $("codeLine").textContent = data.code + " · Member Board";
    if (window.IHCCBoardWelcome) window.IHCCBoardWelcome.start(data.code);
    $("ini").textContent = data.code.slice(0, 5);
    $("joinBtn").textContent = "Join " + (data.join_label || data.board);
    $("joinTop").textContent = $("joinBtn").textContent; $("joinTop").hidden = false;
    showLogo();
    var chips = $("chips"); chips.textContent = "";
    var nv = Math.min(12, data.squad.length), no = data.squad.length - nv;
    chips.appendChild(el("li", "", data.squad.length + (data.squad.length === 1 ? " player" : " players") + ": " + nv + " Voting Members" + (no ? " and " + no + (no === 1 ? " Squad Player" : " Squad Players") : "")));
    $("aboutText").textContent = data.about || (data.board + " is a Member Board of the International Hand Cricket Council. Its players take part in IHCC tournaments, series and elections under the IHCC Constitution.");
    (function () {
      var ch = data.channels || {}, ul = $("chanList"); ul.textContent = "";
      function add(url, ok, label) { if (!url || !ok.test(url)) return; var li = el("li", ""), a = el("a", "", label); if (ok === CH_WA) window.IHCC.withIcon(a, "message-circle"); a.href = url; a.rel = "noopener noreferrer"; a.target = "_blank"; a.setAttribute("aria-label", label + " (opens in a new tab)"); li.appendChild(a); ul.appendChild(li); }
      add(ch.wa, CH_WA, "Join the WhatsApp channel of the " + data.board); add(ch.yt, CH_YT, "Watch the YouTube channel of the " + data.board);
      $("chanBox").hidden = !ul.firstChild; $("h-chan").textContent = data.board + " channels";
    })();
    $("verified").textContent = "";
    var b = el("strong", "", "Board election. "); $("verified").appendChild(b);
    if (data.leaders_set && data.reported_on) {
      var d = new Date(data.reported_on + "T00:00:00");
      var ds = d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
      $("verified").appendChild(document.createTextNode("The board reported its election to IHCC on " + ds + ". The leaders confirmed in writing that the election was held. IHCC keeps the record."));
      if (data.leaders_updated && data.leaders_updated > data.reported_on) {
        var du = new Date(data.leaders_updated + "T00:00:00");
        $("verified").appendChild(document.createTextNode(" The leaders were last updated on " + du.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) + "."));
      }
    } else {
      $("verified").appendChild(document.createTextNode("The board has not yet reported its internal election to IHCC. Its leaders are not recorded yet."));
    }

    var box = $("leadersBox"); box.textContent = "";
    if (!data.leaders_set) { var nl = el("div", "card"); nl.appendChild(el("p", "", "The Team Director, Deputy Director and Media Manager of this board are not recorded yet. They will appear here after the board holds its internal election and reports it to IHCC.")); box.appendChild(nl); }
    data.leaders.forEach(function (L) {
      var a = el("article", "card leader"); a.setAttribute("aria-label", ROLE_NAME[L.role]);
      a.appendChild(el("span", "role", ROLE_NAME[L.role])); a.appendChild(document.createTextNode(" "));
      var nm = el("div", "lnames"); nm.appendChild(el("span", "dn", L.display_name)); nm.appendChild(document.createTextNode(".. ")); nm.appendChild(el("br"));
      nm.appendChild(el("span", "lrn", "Real name: " + L.real_name)); a.appendChild(nm); a.appendChild(document.createTextNode(" "));
      if (L.wa) {
        var msg = "Assalam o Alaikum, I am contacting you from the IHCC " + data.board + " page.";
        var w = el("a", "wa", "Chat on WhatsApp"); window.IHCC.withIcon(w, "message-circle"); w.href = "https://wa.me/" + encodeURIComponent(L.wa) + "?text=" + encodeURIComponent(msg);
        w.target = "_blank"; w.rel = "noopener noreferrer";
        w.setAttribute("aria-label", "Chat on WhatsApp with " + L.display_name + ", " + ROLE_NAME[L.role] + ". Opens WhatsApp."); a.appendChild(w);
      } else a.appendChild(el("span", "wa-off", "WhatsApp: Not available"));
      box.appendChild(a);
    });

    renderSquad();

    var subj = "[IHCC] Problem on the page of " + data.board;
    var body = "Assalam o Alaikum,\n\nBoard page: " + data.board + "\nPage link: " + location.origin + location.pathname + "?board=" + data.code + "\n\nThe problem:\n\n";
    $("reportLink").href = "mailto:handcricket.ihcc@gmail.com?subject=" + encodeURIComponent(subj) + "&body=" + encodeURIComponent(body);
    $("status").hidden = true; $("content").hidden = false; $("jump").hidden = false;
    myBoardShow();
  }

  function listText() {
    var fn = FMT_NAME[FMT], lines = [data.board, "IHCC board page", fn + " squad", ""];
    fmtOrder().forEach(function (x) { var p = x.p, cp = p.caps && p.caps[FMT]; if (x.n === 1) lines.push("Voting Members"); if (x.n === 13) { lines.push(""); lines.push("Squad Players"); } lines.push("•" + x.n + ", Display name, " + p.display_name + ".. Real name, " + p.real_name + (cp === "captain" ? ".. Captain" : "") + (cp === "vice" ? ".. Vice Captain" : "") + (p.role ? ".. " + ROLE_NAME[p.role] : "")); });
    return lines.join("\n");
  }
  (function () {
    var tabs = Array.prototype.slice.call(document.querySelectorAll("#fmtTabs button"));
    function pick(b, focus) {
      FMT = b.getAttribute("data-fmt");
      tabs.forEach(function (t) { var on = t === b, nm = t.getAttribute("data-name"); t.setAttribute("aria-selected", on ? "true" : "false"); t.tabIndex = on ? 0 : -1; t.setAttribute("aria-label", nm + (on ? ", selected" : ", not selected")); if (on) t.setAttribute("aria-current", "true"); else t.removeAttribute("aria-current"); });
      $("fmtPanel").setAttribute("aria-labelledby", b.id);
      if (data) renderSquad(); if (focus) b.focus();
    }
    tabs.forEach(function (b, i) {
      b.addEventListener("click", function () { pick(b, false); });
      b.addEventListener("keydown", function (e) {
        var k = e.key, j = -1;
        if (k === "ArrowRight") j = (i + 1) % tabs.length; else if (k === "ArrowLeft") j = (i + tabs.length - 1) % tabs.length; else if (k === "Home") j = 0; else if (k === "End") j = tabs.length - 1;
        if (j >= 0) { e.preventDefault(); pick(tabs[j], true); }
      });
    });
  })();
  $("copyBtn").addEventListener("click", function () {
    var box = $("copyMsg"), t = listText();
    function fallback() {
      var ta = document.createElement("textarea"); ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) {} document.body.removeChild(ta);
      say(box, ok ? "The list is copied." : "Could not copy. Please use Download list.", !ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { say(box, "The list is copied.", false); }, fallback); else fallback();
  });
  $("dlBtn").addEventListener("click", function () {
    var box = $("copyMsg");
    try {
      var blob = new Blob([listText() + "\n"], { type: "text/plain;charset=utf-8" });
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = data.board + " squad list.txt";
      document.body.appendChild(a); a.click(); document.body.removeChild(a); say(box, "The list is downloaded as a text file.", false);
    } catch (e) { say(box, "Could not download. Please use Copy list.", true); }
  });

  /* Print or save as PDF (14 Dec 2026, round 4): only the Team part is printed, in the order of the chosen format */
  (function () {
    var d = $("dlBtn"); if (!d || !window.IHCCPrint) return;
    var pb = window.IHCCPrint.button({ scope: function () { return $("team"); }, title: function () { return (data ? data.board : "Board") + ": " + FMT_NAME[FMT] + " squad"; } });
    d.parentNode.insertBefore(pb, d.nextSibling);
  }());

  // ---- logo ----
  async function showLogo() {
    var c = $("crest"), old = c.querySelector("img"); if (old) old.remove();
    $("ini").hidden = false;
    if (!data.logo) return;
    var key = "ihcc_logo_" + data.code + "_" + data.logo.v, src = "";
    try { src = localStorage.getItem(key) || ""; } catch (e) {}
    if (!src) {
      var r = await sb.rpc("public_board_logo", { p_board: data.code });
      if (r.error || !r.data) return;
      src = "data:" + r.data.mime + ";base64," + r.data.b64;
      try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf("ihcc_logo_" + data.code + "_") === 0) localStorage.removeItem(k); }); localStorage.setItem(key, src); } catch (e) {}
    }
    var img = document.createElement("img"); img.src = src; img.alt = data.logo.alt || "Board logo";
    img.style.cssText = "width:100%;height:100%;object-fit:contain;border-radius:inherit";
    $("ini").hidden = true; c.appendChild(img);
  }

  // ---- announcements ----
  var annOffset = 0;
  function annItem(a) {
    var li = el("li", "card");
    var t = new Date(a.at).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
    li.appendChild(el("p", "small muted", t + " · " + ROLE_NAME[a.role]));
    li.appendChild(el("p", "", a.body)).style.whiteSpace = "pre-wrap";
    return li;
  }
  async function loadNews(reset) {
    if (reset) { annOffset = 0; $("newsBox").textContent = ""; }
    var r = await sb.rpc("public_board_announcements", { p_board: data.code, p_offset: annOffset });
    if (r.error || !r.data) return;
    var ul = $("newsBox").querySelector("ul");
    if (!ul) { ul = el("ul", "log"); ul.style.listStyle = "none"; ul.style.padding = "0"; $("newsBox").appendChild(ul); }
    r.data.items.forEach(function (a) { ul.appendChild(annItem(a)); });
    annOffset += r.data.items.length;
    $("olderBtn").hidden = !r.data.more;
    if (!ul.firstChild) { $("newsBox").appendChild(el("p", "muted", "No announcements yet.")); }
    else { var np = $("newsBox").querySelector("p.muted"); if (np) np.remove(); }
  }
  $("olderBtn").addEventListener("click", function () { loadNews(false); });

  // ---- join (closed for now) ----
  function pjClean(e) { return errText(e).replace(/^E\|[a-z]+\|/, ""); }
  var PJ_NAME = { td_pending: "Waiting for the Team Director or Deputy Director", sent: "Approved by the board, waiting for the General Secretary", approved: "Approved. You are in the squad", rejected: "Not approved", withdrawn: "Withdrawn" };
  async function pjLoad(focusTitle) {
    var box = $("joinBox"); box.hidden = false;
    var sess = null;
    try { var s = await sb.auth.getSession(); sess = s.data && s.data.session; } catch (e) {}
    $("joinSignedOut").hidden = !!sess; $("joinForm").hidden = !sess;
    if (sess) {
      $("joinWho").textContent = "Signed in as " + (sess.user.email || "") + ". You can fill this form for yourself or for another player. Write the player\u2019s own Gmail address in the Gmail box.";
      var ul = $("pjList"); ul.textContent = "";
      var r = await sb.rpc("pj_my", { p_board: data.code });
      var rows = (!r.error && r.data) || [];
      rows.forEach(function (x) {
        var li = el("li", "", x.display_name + ": " + PJ_NAME[x.status] + (x.reason ? ". Reason: " + x.reason : "") + ". ");
        if (x.status === "td_pending" || x.status === "sent") {
          var b = el("button", "secondary", "Withdraw"); b.type = "button"; b.setAttribute("aria-label", "Withdraw the request for " + x.display_name);
          b.addEventListener("click", async function () { var w = await sb.rpc("pj_withdraw", { p_id: x.id }); if (w.error) { say($("joinMsg"), pjClean(w.error), true); return; } await pjLoad(false); say($("joinMsg"), "Your request is withdrawn.", false); });
          li.appendChild(b);
        }
        ul.appendChild(li);
      });
      if (!rows.length) ul.appendChild(el("li", "", "None yet."));
    }
    if (focusTitle) $("joinTitle").focus();
  }
  $("joinBtn").addEventListener("click", function () { if (!sb || !data) return; pjLoad(true); });
  $("joinTop").addEventListener("click", function () { $("joinBtn").click(); });
  $("joinSign").addEventListener("click", async function () {
    try { sessionStorage.setItem("ihcc_join", "1"); sessionStorage.setItem("ihcc_board", data.code); } catch (e) {}
    try { await sb.auth.signOut({ scope: "global" }); } catch (e) {}
    sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + (location.pathname === "/" || /\.html$/.test(location.pathname) ? location.pathname : location.pathname + ".html"), queryParams: { prompt: "select_account" } } });
  });
  $("pjOut").addEventListener("click", async function () { try { await sb.auth.signOut({ scope: "global" }); } catch (e) {} await pjLoad(false); say($("joinMsg"), "You are signed out.", false); });
  $("pjSend").addEventListener("click", async function () {
    var g = document.querySelector("input[name=pjGender]:checked");
    var need = function (id, t) { return { id: id, ok: !!$(id).value.trim(), text: t }; };
    var sum = window.IHCC.form.run([
      need("pjDisplay", "Write the display name."), need("pjReal", "Write your real name."), need("pjCity", "Write your city."), need("pjCountry", "Write your country."),
      need("pjWa", "Write your WhatsApp number with the country code."), need("pjEmail", "Write the Gmail address of the player."),
      { id: "pjMale", ok: !!g, text: "Choose Male or Female." },
      { id: "pjFinal", ok: $("pjFinal").checked, text: "Tick the box to submit the final form." },
      { id: "pjStmt", ok: $("pjStmt").checked, text: "Tick the box to confirm your statement was given." }
    ]);
    if (sum) { say($("joinMsg"), sum, true); return; }
    var r = await sb.rpc("pj_submit", { p_board: data.code, p_display: $("pjDisplay").value, p_real: $("pjReal").value, p_city: $("pjCity").value, p_country: $("pjCountry").value, p_email: $("pjEmail").value,
      p_whatsapp: $("pjWa").value, p_gender: g ? g.value : "", p_final: $("pjFinal").checked, p_statement: $("pjStmt").checked });
    if (r.error) { say($("joinMsg"), pjClean(r.error), true); return; }
    ["pjDisplay", "pjReal", "pjCity", "pjCountry", "pjEmail", "pjWa"].forEach(function (i) { $(i).value = ""; });
    if (g) g.checked = false; $("pjFinal").checked = false; $("pjStmt").checked = false;
    await pjLoad(false); say($("joinMsg"), "Sent to the Team Director and Deputy Director. Either of them has seven days to decide. Then the General Secretary also has seven days.", false);
  });

  // ---- leader bar: login link for leaders, Management link when signed in ----
  var barBusy = false;
  async function loadBar() {
    if (!sb || !data || barBusy) return; barBusy = true;
    try {
      var bar = $("leaderBar"); bar.textContent = "";
      if (!data.leaders_set) { bar.hidden = true; svRender(null); return; }
      var link = "board-manage?board=" + encodeURIComponent(data.code);
      var role = null, email = "", fresh = 0, sess = null;
      try {
        var s = await sb.auth.getSession(); sess = s.data && s.data.session;
        if (sess) {
          var r = await sb.rpc("board_my_role", { p_board: data.code });
          if (!r.error && r.data && r.data.role) { role = r.data.role; email = r.data.email || ""; fresh = (r.data.notifications || []).length; }
        }
      } catch (e) {}
      bar.hidden = false;
      if (role) {
        bar.appendChild(el("p", "", "You are signed in as the " + ROLE_NAME[role] + " of this board (" + email + ")."));
        var m = el("a", "btn", fresh ? "Management (" + fresh + " new)" : "Management"); m.href = link; m.id = "manageLink"; m.setAttribute("data-sk", "G"); m.setAttribute("aria-keyshortcuts", "Alt+G"); bar.appendChild(m);
        var o = el("button", "secondary", "Sign out"); o.type = "button"; o.setAttribute("data-sk", "O"); o.setAttribute("aria-keyshortcuts", "Alt+O");
        o.addEventListener("click", async function () { try { await sb.auth.signOut(); } catch (e) {} loadBar(); });
        bar.appendChild(o);
      } else {
        bar.appendChild(el("p", "", "Are you the Team Director, Deputy Director or Media Manager of this board?"));
        var l = el("a", "btn secondary", "Leader login"); l.href = link; l.id = "leaderLogin"; l.setAttribute("data-sk", "G"); l.setAttribute("aria-keyshortcuts", "Alt+G"); bar.appendChild(l);
        if (sess) {
          bar.appendChild(el("p", "", "You are signed in as " + (sess.user.email || "") + "."));
          var o2 = el("button", "secondary", "Sign out"); o2.type = "button";
          o2.addEventListener("click", async function () { try { await sb.auth.signOut(); } catch (e) {} loadBar(); });
          bar.appendChild(o2);
        } else {
          bar.appendChild(el("p", "", "Are you a Voting Member of this board? Sign in with Google to take part in a vote of the board, if one is open."));
          var sv = el("button", "secondary", "Voting Member sign in"); sv.type = "button"; sv.id = "svSign";
          sv.addEventListener("click", async function () {
            try { sessionStorage.setItem("ihcc_vote", "1"); sessionStorage.setItem("ihcc_board", data.code); } catch (e) {}
            try { await sb.auth.signOut({ scope: "global" }); } catch (e) {}
            sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + (location.pathname === "/" || /\.html$/.test(location.pathname) ? location.pathname : location.pathname + ".html"), queryParams: { prompt: "select_account" } } });
          });
          bar.appendChild(sv);
        }
      }
      await svRender(sess);
    } finally { barBusy = false; }
  }

  // ---- squad vote (rules 2.27 to 2.29): only for signed-in Voting Members and the leaders ----
  function svWhen(x) { return new Date(x).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
  var SV_OFFICE = { director: "Team Director", deputy: "Deputy Director" };
  function svIntro(v) {
    if (v.kind === "first12_move") return "The Team Director or the Deputy Director has asked for a swap in the first twelve. " + v.name1 + " comes up from the places thirteen to thirty. " + v.name2 + " goes down from the first twelve.";
    if (v.kind === "first12_remove") return "The Team Director or the Deputy Director has asked to remove " + v.name1 + ", a Voting Member, from the squad.";
    if (v.kind === "order_remove") return "The Team Director or the Deputy Director has asked to remove " + v.name1 + " from the squad.";
    return "A request has been opened to end the office of " + v.name1 + " as " + (SV_OFFICE[v.office] || "leader") + ". If it passes, he becomes an ordinary player and stays in the squad, and the Voting Members then vote for the new holder.";
  }
  function svRadios(box, name, rows) {
    var fs = el("fieldset", "", ""); fs.appendChild(el("legend", "", rows.legend));
    rows.items.forEach(function (o, n) {
      var d = el("div", "ck"); var i = el("input"); i.type = "radio"; i.name = name; i.id = name + "-" + n; i.value = o[0];
      var lb = el("label", "", o[1]); lb.setAttribute("for", i.id); d.appendChild(i); d.appendChild(lb); fs.appendChild(d);
    });
    box.appendChild(fs);
  }
  async function svAfter(sess, msg) {
    var pr = await sb.rpc("public_board_page", { p_board: data.code }); if (!pr.error && pr.data && pr.data.open) { data = pr.data; render(); }
    await loadBar(); await svRender(sess, msg); $("h-vote").focus();
  }
  async function svRender(sess, doneText) {
    var sec = $("vote"), box = $("voteBox"); box.textContent = "";
    if (!sess || !sb || !data) { sec.hidden = !doneText; if (!doneText) return; }
    var v = null;
    if (sess) { var r = await sb.rpc("sv_open", { p_board: data.code }); v = (!r.error && r.data && r.data.open) ? r.data : null; }
    if (!v && !doneText) { sec.hidden = true; return; }
    sec.hidden = false;
    if (doneText) box.appendChild(el("p", "", doneText));
    if (!v) { return; }
    if (v.type === "election") {
      var off = SV_OFFICE[v.seat] || "leader";
      box.appendChild(el("p", "", "The seat of the " + off + " is empty. The Voting Members choose the new holder. Round " + v.round + " closes " + svWhen(v.ends_at) + ". A player who gets " + v.need + " votes is elected at once. If nobody does, a new round of forty-eight hours begins."));
      (v.prev || []).forEach(function (p) { box.appendChild(el("p", "muted small", "Round " + p.round + " ended: " + ((p.counts || []).map(function (c) { return c.name + " " + c.votes; }).join(", ") || "no votes") + ".")); });
      if (v.my_vote) {
        var nm = (v.candidates.filter(function (c) { return c.id === v.my_vote; })[0] || {}).name || "a player";
        box.appendChild(el("p", "", "In this round you voted for " + nm + ". A vote is final. The count is shown after the round."));
      } else if (v.can_vote) {
        svRadios(box, "seChoice", { legend: "Your vote for the " + off, items: v.candidates.map(function (c) { return [c.id, c.position + ". " + c.name]; }) });
        box.appendChild(el("p", "muted small", "Your vote is final for this round. The board sees only the count after the round, not who voted for whom."));
        var gs = el("button", "", "Cast my vote"); gs.type = "button"; gs.id = "svGo";
        gs.addEventListener("click", async function () {
          var c = document.querySelector("input[name=seChoice]:checked");
          if (!c) { say($("voteMsg"), "Choose a player first.", true); return; }
          gs.disabled = true; var x = await sb.rpc("sv_seat_cast", { p_id: v.id, p_candidate: c.value }); gs.disabled = false;
          if (x.error) { say($("voteMsg"), pjClean(x.error), true); return; }
          await svAfter(sess, x.data && x.data.status === "done" ? "Your vote is recorded. A new " + off + " is elected." : "Your vote is recorded.");
        });
        box.appendChild(gs);
      } else { box.appendChild(el("p", "", "Only the Voting Members of this board vote.")); }
      return;
    }
    box.appendChild(el("p", "", svIntro(v)));
    box.appendChild(el("p", "", "Reason: " + v.reason));
    box.appendChild(el("p", "", "The vote closes " + svWhen(v.due_at) + ". " + v.need + " yes votes of " + v.eligible + " Voting Members are needed. So far: " + v.yes + " yes, " + v.no + " no."));
    if (v.my_vote !== null && v.my_vote !== undefined) {
      box.appendChild(el("p", "", "You voted " + (v.my_vote ? "yes" : "no") + ". A vote is final."));
    } else if (v.can_vote) {
      svRadios(box, "svChoice", { legend: "Your vote on this request", items: [["yes", "Yes"], ["no", "No"]] });
      box.appendChild(el("p", "muted small", "Your vote is final. The board sees only the count, not who voted how."));
      var go = el("button", "", "Cast my vote"); go.type = "button"; go.id = "svGo";
      go.addEventListener("click", async function () {
        var c = document.querySelector("input[name=svChoice]:checked");
        if (!c) { say($("voteMsg"), "Choose yes or no first.", true); return; }
        go.disabled = true; var x = await sb.rpc("sv_cast", { p_id: v.id, p_yes: c.value === "yes" }); go.disabled = false;
        if (x.error) { say($("voteMsg"), pjClean(x.error), true); return; }
        var st = x.data && x.data.status, msg = "Your vote is recorded.";
        if (st === "applied") msg = "Your vote is recorded. The request passed and is done.";
        else if (st === "rejected") msg = "Your vote is recorded. The request did not pass.";
        await svAfter(sess, msg);
      });
      box.appendChild(go);
    } else {
      box.appendChild(el("p", "", v.is_target ? "This vote is about you, so you do not vote." : v.is_requester ? "You opened this request. You can take it back on the Management page." : "You cannot vote on this request. Only the Voting Members of this board vote, and not the player it is about."));
    }
  }

  // ---- start ----
  async function afterPage(r) {
    if (r.error || !r.data) { status("This board was not found. Please open a board from the Boards page.", true); return; }
    if (!r.data.open) {
      document.title = r.data.board + " - IHCC"; $("boardTitle").textContent = r.data.board; $("codeLine").textContent = r.data.code + " · Member Board"; (function () { var f = window.IHCC.flag(r.data.board), cl = $("codeLine"); if (f && cl) cl.insertBefore(f, cl.firstChild); }());
      status("The page of this board is not open yet. It opens after the board reports its election to IHCC.", false); return;
    }
    data = r.data; render(); await loadNews(true); await loadBar();
    var wantJoin = false; try { wantJoin = sessionStorage.getItem("ihcc_join") === "1"; sessionStorage.removeItem("ihcc_join"); } catch (e) {}
    if (wantJoin) { await pjLoad(true); }
    var wantVote = false; try { wantVote = sessionStorage.getItem("ihcc_vote") === "1"; sessionStorage.removeItem("ihcc_vote"); } catch (e) {}
    if (wantVote) { if (!$("vote").hidden) $("h-vote").focus(); else say($("voteMsg"), "No vote is open for you on this board now.", false); $("vote").hidden = false; }
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
    findPlayer();
  }

  /* From Search IHCC (14 Dec 2026, round 4): board?board=PHCB&player=<display name>&pos=<place in the squad>.
     Focus moves to that player's line in the Team list (it is read exactly as before) and the line glows gold for a
     moment (colour only when the phone asks for less motion). If the player is no longer in the squad, the page opens
     at the top with the line "This player is no longer in the squad." The player part is then taken out of the address. */
  function findPlayer() {
    var want = (params.get("player") || "").trim().toLowerCase(), pos = params.get("pos") || "";
    if (!want && !pos) return;
    try { var u = new URL(location.href); u.searchParams.delete("player"); u.searchParams.delete("pos"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); } catch (e) {}
    var lis = Array.prototype.slice.call(document.querySelectorAll("#teamList li, #squadList li"));
    var hit = lis.filter(function (li) { return want && li.getAttribute("data-dn") === want && (!pos || li.getAttribute("data-pos") === pos); })[0]
      || lis.filter(function (li) { return want && li.getAttribute("data-dn") === want; })[0];
    if (!hit) {
      var m = $("playerMsg");
      if (!m) { m = el("p", "msg", ""); m.id = "playerMsg"; m.setAttribute("role", "status"); m.tabIndex = -1; $("content").insertBefore(m, $("content").firstChild); }
      m.hidden = false; m.textContent = "This player is no longer in the squad.";
      window.scrollTo(0, 0); try { m.focus({ preventScroll: true }); } catch (e) { m.focus(); }
      return;
    }
    hit.tabIndex = -1;
    try { hit.scrollIntoView({ block: "center" }); } catch (e) { hit.scrollIntoView(); }
    try { hit.focus({ preventScroll: true }); } catch (e) { hit.focus(); }
    hit.classList.remove("found"); void hit.offsetWidth; hit.classList.add("found");
    setTimeout(function () { hit.classList.remove("found"); }, 4000);
    hit.addEventListener("blur", function () { hit.removeAttribute("tabindex"); }, { once: true });
  }

  /* "My board" (14 Dec 2026, round 4): kept only on this device (no sign-in). The home page then shows a "My board"
     card below the Match Centre. The button says what it will do: "Make this my board" or "Remove as my board". */
  var MYKEY = "ihcc-my-board";
  function myBoard() { try { return (localStorage.getItem(MYKEY) || "").toUpperCase(); } catch (e) { return ""; } }
  function myBoardShow() {
    var b = $("myBoardBtn"); if (!b || !data) return;
    $("myBoardTxt").textContent = myBoard() === String(data.code).toUpperCase() ? "Remove as my board" : "Make this my board";
  }
  if ($("myBoardBtn")) $("myBoardBtn").addEventListener("click", function () {
    if (!data) return;
    var c = String(data.code).toUpperCase(), on = myBoard() !== c, msg = $("myBoardMsg"), t;
    try { if (on) localStorage.setItem(MYKEY, c); else localStorage.removeItem(MYKEY); } catch (e) { msg.textContent = "This phone does not let the site remember it."; return; }
    myBoardShow();
    t = on ? data.board + " is now your board. The home page shows it below the Match Centre." : data.board + " is no longer your board.";
    msg.textContent = ""; setTimeout(function () { msg.textContent = t; }, 60);
  });
  function start() {
    if (!code) { status("Please open a board from the Boards page.", true); return; }
    if (!sb) { status("The page could not load. Please check your internet and reload.", true); return; }
    window.IHCCLoad.run({
      box: $("status"),
      loading: "Loading the board page.",
      skeleton: { kind: "lines", rows: 8 },
      failed: "The board page could not be loaded.",
      what: "loading the board page",
      load: function () { return window.IHCCLoad.withTimeout(Promise.resolve(sb.rpc("public_board_page", { p_board: code }))); },
      done: function (r) {
        if (r && r.error && /fetch|network|timeout|load failed|abort|failed to/i.test(String(r.error.message || r.error))) return false;
        afterPage(r);
      }
    });
  }
  sb && sb.auth.onAuthStateChange(function (evt) { if ((evt === "SIGNED_IN" || evt === "SIGNED_OUT") && data) loadBar(); });
  start();
})();
