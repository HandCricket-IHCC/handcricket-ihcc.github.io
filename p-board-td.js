(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function clean(e) { var t = String((e && e.message) || "Something went wrong."); return /^E\|/.test(t) ? t.split("|").slice(2).join("|") : t; }
  function say(text, err) { var b = $("tdMsg"); b.hidden = false; b.className = "msg" + (err ? " err" : ""); b.textContent = text; b.focus(); }
  function when(t) { return new Date(t).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
  var sb = null, board = "", busy = false;
  var KIND = { order_13_30: "Change of place", first12_move: "Swap into the first twelve", first12_remove: "Removal of a Voting Member", order_remove: "Removal of a player", leader_remove: "End of an office", player_leaves: "Player left", media_removed: "Media Manager removed" };
  var VK = { first12_move: 1, first12_remove: 1, order_remove: 1, leader_remove: 1 };
  var ST = { pending: "Waiting", applied: "Done", rejected: "Rejected", cancelled: "Declined" };

  function fill(sel, rows, from, to) {
    sel.textContent = "";
    rows.forEach(function (p) { if (p.position >= from && p.position <= to) { var o = el("option", "", p.position + ". " + p.display_name); o.value = p.id; sel.appendChild(o); } });
  }
  async function load(sbx, code, me) {
    var box = $("m-td"); sb = sbx; board = code;
    if (!me || (me.role !== "director" && me.role !== "deputy")) { box.hidden = true; return; }
    box.hidden = false;
    var s = await sb.rpc("td_squad_mine", { p_board: board }); var rows = (!s.error && s.data) || [];
    fill($("ordPlayer"), rows, 13, 99); fill($("f12In"), rows, 13, 99); fill($("f12Out"), rows, 1, 12); fill($("lvPlayer"), rows, 1, 99); fill($("rmPlayer"), rows, 1, 99);
    $("ldSend").textContent = me.role === "director" ? "Open the vote to end the office of the Deputy Director" : "Open the vote to end the office of the Team Director";
    var r = await sb.rpc("td_requests_mine", { p_board: board }); var list = (!r.error && r.data) || [];
    var ul = $("tdList"); ul.textContent = "";
    list.forEach(function (q) {
      var txt = KIND[q.kind] + ": " + ST[q.status] + ". " + when(q.created_at) + (q.player ? ". " + q.player : "") + (q.player2 ? " and " + q.player2 : "") + (q.new_position ? ", new place " + q.new_position : "") + (q.reason ? ". " + q.reason : "") + (q.note ? ". Note: " + q.note : "") + (q.mine ? "." : ". Sent by the other leader.");
      if (VK[q.kind] && q.status === "pending") txt = KIND[q.kind] + ", vote is open: " + (q.player || "") + (q.player2 ? " comes up and " + q.player2 + " goes down" : "") + ". " + q.yes + " yes and " + q.no + " no so far; " + q.need + " yes of " + q.eligible + " are needed. It closes " + when(q.due_at) + ". Reason: " + (q.reason || "") + (q.mine ? "." : ". Opened by the other leader.");
      var li = el("li", "", txt);
      if (VK[q.kind] && q.status === "pending" && q.mine) {
        var wb = el("button", "secondary", "Take it back"); wb.type = "button"; wb.setAttribute("aria-label", "Take back the swap vote for " + q.player);
        wb.addEventListener("click", async function () {
          if (busy) return; busy = true; var x = await sb.rpc("sv_withdraw", { p_id: q.id }); busy = false;
          if (x.error) { say(clean(x.error), true); return; }
          say("The vote is taken back. It does not count for the month."); load(sb, board, me);
        });
        li.appendChild(document.createTextNode(" ")); li.appendChild(wb);
      }
      if (q.kind === "order_13_30" && q.status === "pending" && !q.mine) {
        [["Confirm", true], ["Decline", false]].forEach(function (a) {
          var b = el("button", "secondary", a[0]); b.type = "button"; b.setAttribute("aria-label", a[0] + " the change for " + q.player);
          b.addEventListener("click", async function () {
            if (busy) return; busy = true; var x = await sb.rpc("td_order_confirm", { p_id: q.id, p_accept: a[1] }); busy = false;
            if (x.error) { say(clean(x.error), true); return; }
            say(a[1] ? "Confirmed. The order is changed." : "Declined."); if (a[1]) { location.reload(); return; } load(sb, board, me);
          });
          li.appendChild(document.createTextNode(" ")); li.appendChild(b);
        });
      }
      ul.appendChild(li);
    });
    if (!list.length) ul.appendChild(el("li", "", "None yet."));
    box._me = me;
  }
  async function send(fn, args, ok, reset) {
    if (busy) return; busy = true; var x = await sb.rpc(fn, args); busy = false;
    if (x.error) { say(clean(x.error), true); return; }
    (reset || []).forEach(function (i) { var e = $(i); if (e.type === "checkbox") e.checked = false; else e.value = ""; });
    say(ok); load(sb, board, $("m-td")._me);
  }
  $("ordSend").addEventListener("click", function () { send("td_order_propose", { p_board: board, p_player: $("ordPlayer").value, p_new_pos: parseInt($("ordPos").value, 10) || 0, p_reason: $("ordWhy").value }, "Sent. The other leader must confirm.", ["ordPos", "ordWhy"]); });
  $("f12Send").addEventListener("click", function () { send("td_first12_request", { p_board: board, p_in: $("f12In").value, p_out: $("f12Out").value, p_reason: $("f12Why").value }, "The vote is open for forty-eight hours. Tell the Voting Members to sign in on your board page and vote.", ["f12Why"]); });
  $("rmSend").addEventListener("click", function () { send("td_remove_request", { p_board: board, p_player: $("rmPlayer").value, p_reason: $("rmWhy").value }, "The removal vote is open for forty-eight hours. Tell the Voting Members to sign in on your board page and vote.", ["rmWhy"]); });
  $("ldSend").addEventListener("click", function () { send("td_leader_remove_request", { p_board: board, p_reason: $("ldWhy").value }, "The vote is open for forty-eight hours. Tell the Voting Members to sign in on your board page and vote.", ["ldWhy"]); });
  $("lvSend").addEventListener("click", function () { send("td_leave_record", { p_board: board, p_player: $("lvPlayer").value, p_note: $("lvNote").value }, "Sent to the General Secretary.", ["lvNote"]); });
  $("mrSend").addEventListener("click", function () { send("td_media_removed", { p_board: board, p_note: $("mrNote").value }, "Sent to the General Secretary.", ["mrNote"]); });
  window.__tdLoad = load;
})();
