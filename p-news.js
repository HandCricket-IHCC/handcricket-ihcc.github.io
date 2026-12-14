(function () {
  var sec = document.querySelector('section[aria-labelledby="n"]');
  if (!sec || !window.IHCCNews) return;
  /* 14 Dec 2026: every news item gets its own address (news#n-2026-12-03-the-constitution-and-the-rule-book-are-i,
     the same rule as tools/searchindex.py) and a "Share this news" button that shares only that address and the title. */
  function newsId(date, title) {
    var slug = String(title || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/g, "");
    return "n-" + date + "-" + slug;
  }
  function decorate(art) {
    var h = art.querySelector("h3"), t = art.querySelector("time"); if (!h || !t || art.querySelector(".sharebar")) return;
    var title = h.textContent.replace(/^\s+|\s+$/g, ""), id = newsId(t.getAttribute("datetime"), title);
    art.id = id; h.tabIndex = -1;
    if (window.IHCC && window.IHCC.shareButton) {
      var bar = window.IHCC.shareButton("Share this news", { title: title, text: title + ", IHCC", url: window.IHCC.SITE + "news#" + id });
      bar.querySelector("button").setAttribute("aria-label", "Share this news: " + title);
      art.appendChild(bar);
    }
  }
  function all() { sec.querySelectorAll("article.news").forEach(decorate); }
  function toHash() {
    var id = decodeURIComponent((location.hash || "").slice(1)); if (!/^n-/.test(id)) return;
    var a = document.getElementById(id), h = a && a.querySelector("h3"); if (h) { h.focus(); a.scrollIntoView(); }
  }
  all();
  IHCCNews.load(function (items) {
    sec.querySelectorAll("article.news").forEach(function (a) { a.remove(); });
    items.forEach(function (n) {
      var art = document.createElement("article"); art.className = "news";
      var h = document.createElement("h3"); h.textContent = n.title; art.appendChild(h);
      var t = document.createElement("time"); t.setAttribute("datetime", n.published_on); t.textContent = IHCCNews.fmtDate(n.published_on); art.appendChild(t);
      IHCCNews.body(art, n.body);
      sec.appendChild(art);
    });
    var u = document.querySelector(".updated");
    if (u) u.textContent = "Last updated: " + IHCCNews.fmtDate(items[0].published_on);
    all(); toHash();
  });
  window.addEventListener("hashchange", toHash);
  setTimeout(toHash, 0);
})();
