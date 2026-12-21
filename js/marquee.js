/* ==========================================================================
   Vaurel — Home page first screen and moving banner
   First screen: sized to the phone's real visible height (measured when the
   page opens and when it's rotated), so it fills the screen exactly, even
   with Safari's floating toolbar. CSS falls back to 100svh without this.
   The banner always moves. Tapping or clicking it (or Enter / Space) pauses
   it, and doing it again starts it, so anyone can stop the motion (WCAG 2.2.2).
   ========================================================================== */
(function () {
  "use strict";
  document.querySelectorAll(".marquee").forEach(function (bar) {
    bar.setAttribute("role", "button");
    bar.setAttribute("tabindex", "0");
    bar.setAttribute("aria-pressed", "false");
    bar.setAttribute("aria-label", "Vaurel highlights, moving. Press to pause.");
    function toggle() {
      var paused = bar.classList.toggle("is-paused");
      bar.setAttribute("aria-pressed", paused ? "true" : "false");
      bar.setAttribute("aria-label", "Vaurel highlights, " + (paused ? "paused. Press to play." : "moving. Press to pause."));
    }
    bar.addEventListener("click", toggle);
    bar.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
    });
  });

  // Fill the first screen exactly: use the real visible height, measured once (and again on rotation),
  // not on every scroll, so the page doesn't jump when the browser's toolbar shrinks or grows.
  var lastWidth = 0;
  function measure() {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    document.documentElement.style.setProperty("--screen-h", window.innerHeight + "px");
  }
  measure();
  window.addEventListener("resize", measure);
  window.addEventListener("orientationchange", function () { lastWidth = 0; setTimeout(measure, 250); });
  window.addEventListener("pageshow", function () { lastWidth = 0; measure(); });
})();
