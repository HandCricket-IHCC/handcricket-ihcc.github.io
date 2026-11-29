(function () {
  "use strict";
  var p = location.pathname, q = location.search, h = location.hash;
  // An address that ends in .html is shown without it. The page itself does not reload.
  if (/\.html$/.test(p) && window.history && history.replaceState) {
    var np = p.replace(/\/index\.html$/, "/").replace(/\.html$/, "") || "/";
    try { history.replaceState(history.state, "", np + q + h); } catch (e) {}
  }
  // Safety net on the "page not found" page: an address without .html that is a real page is opened with .html.
  if (document.title.indexOf("Page not found") === 0 && /^\/[A-Za-z0-9-]+$/.test(p) && !/[?&]nf=1/.test(q)) {
    location.replace(p + ".html" + (q ? q + "&nf=1" : "?nf=1") + h);
  }
})();
