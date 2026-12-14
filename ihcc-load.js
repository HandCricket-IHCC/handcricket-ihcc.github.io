/* IHCCLoad: one shared way for a page to load its data.
   - Shows one short "Loading" line in a status element (read once by a screen reader).
   - If the data does not come (no internet, timeout, server error) it shows a plain sentence and a real "Try again" button.
   - "Try again" loads only that part again, not the whole page. Focus goes to the status line, so it is never lost.
   - When the phone gets internet back, it tries again by itself once.
   Use:  IHCCLoad.run({ box: element, loading: "Loading the series.", failed: "The series could not be loaded.", load: function () { return promise; }, done: function (data) { ... } });
   done() may return false to say the data was not usable; that counts as a failure.
   Skeleton (14 Dec 2026, round 3): skeleton: { kind: "lines" | "cards", rows: 6 } shows grey placeholder shapes of the
   coming content just after the status box while it loads. They are hidden from screen readers (the one "Loading" line
   is still the only thing read), they stand still when the phone asks for less motion, and they go away when the data
   comes or Try again appears. IHCCLoad.skeleton(o) gives the same shapes to a page that loads in its own way. */
(function () {
  var TIMEOUT_MS = 15000;

  function withTimeout(p) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(new Error("timeout")); }, TIMEOUT_MS);
      p.then(function (v) { clearTimeout(t); resolve(v); }, function (e) { clearTimeout(t); reject(e); });
    });
  }

  function rpcLoader(api, key, body) {
    return function () {
      return withTimeout(fetch(api, { method: "POST", headers: { apikey: key, "Content-Type": "application/json" }, body: body == null ? "{}" : (typeof body === "string" ? body : JSON.stringify(body)) })
        .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); }));
    };
  }

  function skeleton(o) {
    o = o || {}; var kind = o.kind === "cards" ? "cards" : "lines", n = Math.max(1, Math.min(o.rows || 6, 16));
    var d = document.createElement("div"); d.className = "skel skel-" + kind; d.setAttribute("aria-hidden", "true");
    for (var i = 0; i < n; i++) { var b = document.createElement("span"); b.className = "skb"; d.appendChild(b); }
    return d;
  }

  function run(o) {
    var box = o.box, sk = null;
    function skOn() { if (!o.skeleton || sk) return; sk = skeleton(o.skeleton); box.parentNode.insertBefore(sk, box.nextSibling); }
    function skOff() { if (sk) { sk.remove(); sk = null; } }
    var base = box.className.replace(/(^|\s)(ihcc-status|err)(?=\s|$)/g, " ").replace(/\s+/g, " ").trim();
    function cls(extra) { return (base + " ihcc-status" + (extra ? " " + extra : "")).trim(); }
    if (!box.hasAttribute("tabindex")) box.setAttribute("tabindex", "-1");
    if (!box.hasAttribute("role")) box.setAttribute("role", "status");
    var gen = 0;
    var failedNow = false;
    var pending = false;

    function fail() {
      skOff();
      failedNow = true;
      box.className = cls("err");
      box.textContent = (o.failed || "This could not be loaded.") + " Please check your internet connection. ";
      var b = document.createElement("button");
      b.type = "button"; b.className = "ihcc-retry"; b.textContent = "Try again";
      if (o.what) b.setAttribute("aria-label", "Try again, " + o.what);
      b.addEventListener("click", function () { go(true); });
      box.appendChild(b);
    }

    function go(fromUser) {
      if (pending) return;
      pending = true; failedNow = false;
      var my = ++gen;
      box.hidden = false;
      box.className = cls();
      box.textContent = o.loading || "Loading.";
      skOn();
      if (fromUser) { try { box.focus(); } catch (e) {} }
      Promise.resolve().then(function () { return o.load(); }).then(function (data) {
        if (my !== gen) return;
        pending = false; skOff();
        var ok = true;
        try { ok = o.done(data) !== false; } catch (e) { ok = false; }
        if (!ok) { fail(); return; }
        if (box.textContent === (o.loading || "Loading.")) box.textContent = "";
        box.className = base;
        if (box.textContent === "") box.hidden = true;
      }, function () {
        if (my !== gen) return;
        pending = false;
        fail();
      });
    }

    window.addEventListener("online", function () { if (failedNow) go(false); });
    go(false);
    return { reload: function () { go(true); } };
  }

  // true when the problem is the internet or a server that did not answer (not a refusal such as "not allowed")
  function isNetwork(e) {
    if (!e) return false;
    var m = String(e.message || e);
    return /failed to fetch|networkerror|network request failed|load failed|fetch failed|timeout|timed out|abort|err_internet|err_network|err_connection|502|503|504|gateway/i.test(m);
  }

  // For desks and other signed-in pages: show the plain sentence with a Try again button in an existing status box.
  // retry() is called when the button is pressed or the internet comes back. Returns a function that removes the line.
  function failure(box, text, what, retry) {
    var base = box.className.replace(/(^|\s)(ihcc-status|err)(?=\s|$)/g, " ").replace(/\s+/g, " ").trim();
    var done = false;
    function clear() { if (done) return; done = true; window.removeEventListener("online", auto); box.className = base; }
    function again(user) { clear(); box.textContent = "Loading."; if (user) { try { box.focus(); } catch (e) {} } retry(); }
    function auto() { again(false); }
    box.hidden = false;
    box.className = (base + " ihcc-status err").trim();
    if (!box.hasAttribute("tabindex")) box.setAttribute("tabindex", "-1");
    if (!box.hasAttribute("role")) box.setAttribute("role", "status");
    box.textContent = text + " Please check your internet connection. ";
    var b = document.createElement("button");
    b.type = "button"; b.className = "ihcc-retry"; b.textContent = "Try again";
    if (what) b.setAttribute("aria-label", "Try again, " + what);
    b.addEventListener("click", function () { again(true); });
    box.appendChild(b);
    window.addEventListener("online", auto);
    return clear;
  }

  // After a retry worked, put the focus on the first heading of the opened part (the line that held it is gone)
  function focusHeading(scope) {
    var root = (typeof scope === "string" ? document.querySelector(scope) : scope) || document.getElementById("main") || document.body;
    var h = root, all = root.querySelectorAll("h1, h2");
    for (var i = 0; i < all.length; i++) { if (all[i].getClientRects().length) { h = all[i]; break; } }
    if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1");
    try { h.focus(); } catch (e) {}
  }

  window.IHCCLoad = { focusHeading: focusHeading, run: run, skeleton: skeleton, rpc: rpcLoader, withTimeout: withTimeout, isNetwork: isNetwork, failure: failure };
})();
