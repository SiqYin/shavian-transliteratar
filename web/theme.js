/* Applies the saved or system colour scheme before first paint. */
(function () {
  "use strict";
  var saved = null;
  try { saved = localStorage.getItem("shavian-theme"); } catch (e) { saved = null; }
  var dark = saved ? saved === "dark"
    : !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
})();
