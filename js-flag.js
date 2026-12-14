document.documentElement.classList.add("js");
/* the theme chosen in the footer (System, Light, Dark, High contrast) is applied before the page is painted */
try { var th = localStorage.getItem("ihcc-theme"); if (th === "light" || th === "dark" || th === "contrast") document.documentElement.setAttribute("data-theme", th); } catch (e) {}
/* the text size chosen in the footer (Normal, Large, Extra large) is applied before the page is painted too (14 Dec 2026) */
try { var ts = localStorage.getItem("ihcc-text"); if (ts === "large" || ts === "xlarge") document.documentElement.setAttribute("data-text", ts); } catch (e) {}
