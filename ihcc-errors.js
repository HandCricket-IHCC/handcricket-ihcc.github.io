/* One place that turns any error into a short, plain sentence for the screen.
   Errors written by IHCC itself ("E|code|sentence") show their sentence.
   Technical errors (network, sign-in expired, database text) show a plain sentence and the raw text goes to the browser console only. */
(function () {
  "use strict";
  var CONTACT = "If it keeps happening, write to handcricket.ihcc@gmail.com.";
  var RULES = [
    [/failed to fetch|networkerror|network request failed|load failed|err_internet|offline|fetch resource/i, "Could not reach the server. Please check your internet connection and try again."],
    [/jwt|not authenticated|invalid refresh token|refresh_token|session (has )?expired|auth session missing/i, "Your sign-in has expired. Please sign in again."],
    [/too many requests|rate limit|http 429|status 429/i, "Too many requests. Please wait a minute and try again."],
    [/statement timeout|canceling statement|timed? ?out|http 50[234]|status 50[234]|bad gateway|service unavailable|gateway time/i, "The server took too long or is busy. Please try again in a moment."],
    [/permission denied|row-level security|row level security|http 40[13]|status 40[13]/i, "You do not have permission to do this. If you think you should, write to handcricket.ihcc@gmail.com."],
    [/duplicate key|already exists|unique constraint/i, "This already exists. Please reload the page and check."]
  ];
  var TECH = /violates|constraint|sqlstate|pgrst|syntax error|does not exist|schema|undefined|\bnull value\b|unexpected token|is not valid json|typeerror|referenceerror|cannot read prop|invalid input syntax|column "|relation "|function public\.|::|^error:|\bhttp [45]\d\d\b/i;
  var CODES = { "not allowed": "You do not have permission to do this.", "BOARD_FULL": "This board already has 30 players.", "bad email": "Please check the Gmail address and try again.", "bad status": "Please reload the page and try again." };
  function raw(x) {
    if (x == null) return "";
    if (typeof x === "string") return x;
    return String(x.message || x.error_description || x.details || x.hint || x.error || "");
  }
  function text(x) {
    var m = raw(x).trim();
    if (!m) return "Something went wrong. Please try again. " + CONTACT;
    if (/^E\|/.test(m)) { var p = m.split("|").slice(2).join("|").trim(); if (p) return p; }
    m = m.replace(/^E\|/, "");
    if (CODES[m]) return CODES[m];
    for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(m)) { try { console.warn("IHCC error:", m); } catch (e) {} return RULES[i][1]; }
    if (TECH.test(m) || m.length > 220) { try { console.warn("IHCC error:", m); } catch (e) {} return "Something went wrong. Please try again. " + CONTACT; }
    return m;
  }
  window.IHCCErr = { text: text };
})();
