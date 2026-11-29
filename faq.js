(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var list = $("fqList"), tools = $("fqTools");
  if (!list || !tools) return;
  tools.hidden = false;

  var items = Array.prototype.slice.call(list.querySelectorAll("details.fq"));
  var sections = Array.prototype.slice.call(list.querySelectorAll("section.fqt"));
  var box = $("fqSearch"), topic = $("fqTopic"), stat = $("fqStat"), none = $("fqNone");

  function norm(s) {
    s = String(s || "").toLowerCase();
    try { s = s.normalize("NFD").replace(/[̀-ͯ]/g, ""); } catch (e) {}
    return s.replace(/[^a-z0-9؀-ۿ]+/g, " ").trim();
  }
  var index = items.map(function (d) { return norm(d.textContent + " " + (d.getAttribute("data-k") || "")); });

  var timer = 0, announce = 0;
  function run(say) {
    var words = norm(box.value).split(" ").filter(Boolean);
    var t = topic.value, shown = 0;
    items.forEach(function (d, i) {
      var ok = (!t || d.getAttribute("data-t") === t);
      for (var w = 0; ok && w < words.length; w++) { if (index[i].indexOf(words[w]) < 0) ok = false; }
      d.hidden = !ok;
      if (ok) shown++;
    });
    sections.forEach(function (s) { s.hidden = !s.querySelector("details.fq:not([hidden])"); });
    none.hidden = shown !== 0;
    var msg = shown === 0 ? "No question matches." : (words.length || t ? "Showing " + shown + " of " + items.length + " questions." : items.length + " questions. Type a word to search, or choose a topic.");
    clearTimeout(announce);
    announce = setTimeout(function () { stat.textContent = msg; }, say ? 0 : 400);
  }
  function later() { clearTimeout(timer); timer = setTimeout(function () { run(false); }, 200); }

  box.addEventListener("input", later);
  box.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); clearTimeout(timer); run(true); } });
  topic.addEventListener("change", function () { run(true); });

  function setLang(v) {
    list.setAttribute("data-lang", v);
    try { localStorage.setItem("ihcc_faq_lang", v); } catch (e) {}
  }
  Array.prototype.forEach.call(document.getElementsByName("fqLang"), function (r) {
    r.addEventListener("change", function () { if (r.checked) setLang(r.value); });
  });
  try {
    var saved = localStorage.getItem("ihcc_faq_lang");
    if (saved === "en" || saved === "ur") { setLang(saved); $(saved === "en" ? "fqLangEn" : "fqLangUr").checked = true; }
  } catch (e) {}

  $("fqOpen").addEventListener("click", function () {
    var n = 0; items.forEach(function (d) { if (!d.hidden) { d.open = true; n++; } });
    stat.textContent = n + " answers opened.";
  });
  $("fqClose").addEventListener("click", function () {
    items.forEach(function (d) { d.open = false; });
    stat.textContent = "All answers closed.";
  });
  $("fqClear").addEventListener("click", function () {
    box.value = ""; topic.value = ""; run(true); box.focus();
  });

  function goHash() {
    var h = location.hash;
    if (!/^#q-/.test(h)) return;
    var d = document.getElementById(h.slice(1));
    if (!d || d.tagName !== "DETAILS") return;
    box.value = ""; topic.value = ""; run(true);
    d.open = true;
    var s = d.querySelector("summary");
    if (s) { s.scrollIntoView(); s.focus(); }
  }
  window.addEventListener("hashchange", goHash);

  try {
    var p = new URLSearchParams(location.search);
    if (p.get("s")) box.value = p.get("s");
    if (p.get("t") && topic.querySelector('option[value="' + p.get("t").replace(/[^a-z0-9-]/g, "") + '"]')) topic.value = p.get("t");
  } catch (e) {}
  run(true);
  goHash();
})();
