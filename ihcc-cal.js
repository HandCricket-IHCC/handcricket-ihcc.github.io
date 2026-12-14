/* Calendar subscription (14 Dec 2026). The GitHub Action (tools/daily.py) makes calendar/ihcc-wtc.ics with every World
   Test Championship match, and calendar/<board>.ics with the matches of one board, again every day. A calendar app that
   subscribes to one of them shows every match, and changes a time or adds a new match by itself. Each match that is
   still to be played has a reminder one hour before it. Times are stored in world time, so each phone shows its own time;
   the description of each match also gives Pakistan time (PKT).
   IHCCCal.block(title, heading tag, file name, what) gives a box with three ways in:
   - Google Calendar (opens Google Calendar on the web, which then shows the matches in the phone's Calendar app too),
   - other calendar apps (iPhone, Outlook), with a webcal link,
   - "Copy the calendar address", for any other app. The per-match "Add to calendar" buttons stay as they are. */
(function () {
  "use strict";
  var HOST = "handcricket-ihcc.github.io";
  function block(title, htag, file, what) {
    var el = window.IHCC.el, https = "https://" + HOST + "/calendar/" + file + ".ics", web = "webcal://" + HOST + "/calendar/" + file + ".ics";
    var box = el("div", null, "calsub"), h = el(htag, title); window.IHCC.withIcon(h, "calendar"); box.appendChild(h);
    box.appendChild(el("p", "Subscribe once and your calendar shows " + what + ". New matches and changed times appear by themselves, with a reminder one hour before each match."));
    var ul = el("ul");
    var g = el("a", "Add to Google Calendar"); window.IHCC.withIcon(g, "calendar-plus"); g.href = "https://calendar.google.com/calendar/render?cid=" + encodeURIComponent(web); g.target = "_blank"; g.rel = "noopener noreferrer";
    g.setAttribute("aria-label", "Add to Google Calendar, opens in a new tab: " + title);
    var li1 = el("li"); li1.appendChild(g); li1.appendChild(document.createTextNode(". On Android this opens Google Calendar in the browser: press Add, and the matches show in the phone's Calendar app too.")); ul.appendChild(li1);
    var o = el("a", "Subscribe in another calendar app"); o.href = web; o.setAttribute("aria-label", "Subscribe in another calendar app, for example iPhone or Outlook: " + title);
    var li2 = el("li"); li2.appendChild(o); li2.appendChild(document.createTextNode(", for example iPhone or Outlook.")); ul.appendChild(li2);
    box.appendChild(ul);
    var p = el("p", null, "sharebar"), b = el("button", "Copy the calendar address"); b.type = "button"; b.className = "sharebtn copyic";
    var st = el("span", null, "sharemsg"); st.setAttribute("role", "status"); st.setAttribute("aria-live", "polite");
    b.addEventListener("click", function () { window.IHCC.copyText(https).then(function (ok) { st.textContent = ok ? "Calendar address copied." : "Copying did not work on this phone. The address is " + https; }); });
    p.appendChild(b); p.appendChild(document.createTextNode(" ")); p.appendChild(st); box.appendChild(p);
    box.appendChild(el("p", "Google Calendar may use its own reminder time for a subscribed calendar. You can change it in the calendar's settings.", "calhint"));
    return box;
  }
  window.IHCCCal = { block: block };
})();
