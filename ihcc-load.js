/* IHCCLoad: one shared way for a page to load its data.
   - Shows one short "Loading" line in a status element (read once by a screen reader).
   - If the data does not come (no internet, timeout, server error) it shows a plain sentence and a real "Try again" button.
   - "Try again" loads only that part again, not the whole page. Focus goes to the status line, so it is never lost.
   - When the phone gets internet back, it tries again by itself once.
   Use:  IHCCLoad.run({ box: element, loading: "Loading the series.", failed: "The series could not be loaded.", load: function () { return promise; }, done: function (data) { ... } });
   done() may return false to say the data was not usable; that counts as a failure. */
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

  function run(o) {
    var box = o.box;
    var base = box.className.replace(/(^|\s)(ihcc-status|err)(?=\s|$)/g, " ").replace(/\s+/g, " ").trim();
    function cls(extra) { return (base + " ihcc-status" + (extra ? " " + extra : "")).trim(); }
    if (!box.hasAttribute("tabindex")) box.setAttribute("tabindex", "-1");
    if (!box.hasAttribute("role")) box.setAttribute("role", "status");
    var gen = 0;
    var failedNow = false;
    var pending = false;

    function fail() {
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
      if (fromUser) { try { box.focus(); } catch (e) {} }
      Promise.resolve().then(function () { return o.load(); }).then(function (data) {
        if (my !== gen) return;
        pending = false;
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

  window.IHCCLoad = { run: run, rpc: rpcLoader, withTimeout: withTimeout };
})();
