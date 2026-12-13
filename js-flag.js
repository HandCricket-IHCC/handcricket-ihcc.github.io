document.documentElement.classList.add("js");
/* the theme chosen in the footer (System, Light, Dark, High contrast) is applied before the page is painted */
try { var th = localStorage.getItem("ihcc-theme"); if (th === "light" || th === "dark" || th === "contrast") document.documentElement.setAttribute("data-theme", th); } catch (e) {}
