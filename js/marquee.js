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
    bar.setAttribute("aria-label", T("Vaurel highlights, moving. Press to pause."));
    function toggle() {
      var paused = bar.classList.toggle("is-paused");
      bar.setAttribute("aria-pressed", paused ? "true" : "false");
      bar.setAttribute("aria-label", paused ? T("Vaurel highlights, paused. Press to play.") : T("Vaurel highlights, moving. Press to pause."));
    }
    bar.addEventListener("click", toggle);
    bar.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
    });
  });

  // Fill the first screen exactly: use the real visible height, measured once (and again on rotation),
  // not on every scroll, so the page doesn't jump when the browser's toolbar shrinks or grows.
  // Newer iPhone Safari draws the page behind its floating, see-through address bar. That covered strip
  // (the full screen height minus the visible height) is measured too: the first screen reaches down behind
  // the bar, and the moving banner keeps its words just above it.
  var lastWidth = 0;
  function fullHeight() {
    if (window.VAUREL_TEST_FULL_HEIGHT) return window.VAUREL_TEST_FULL_HEIGHT;
    var probe = document.createElement("div");
    probe.style.cssText = "position:fixed;top:0;left:0;width:1px;height:100vh;height:100lvh;visibility:hidden;pointer-events:none";
    document.body.appendChild(probe);
    var h = probe.getBoundingClientRect().height;
    probe.remove();
    return h;
  }
  function measure() {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    var visible = window.innerHeight;
    var gap = Math.max(0, Math.min(160, Math.round(fullHeight() - visible)));
    // Safety net for iPhone Safari 26+ (floating glass bar), in case it doesn't report the covered strip:
    // extend the banner's band below the visible area. Its words stay above the bar either way.
    var ua = navigator.userAgent, v = ua.match(/Version\/(\d+)/);
    if (/iPhone/.test(ua) && v && Number(v[1]) >= 26 && !/CriOS|FxiOS|EdgiOS|Instagram|FBAN|FBAV/.test(ua) && gap < 40) gap = 120;
    var root = document.documentElement.style;
    root.setProperty("--screen-h", visible + gap + "px");
    root.setProperty("--bar-gap", gap + "px");
  }
  measure();
  window.addEventListener("resize", measure);
  window.addEventListener("orientationchange", function () { lastWidth = 0; setTimeout(measure, 250); });
  window.addEventListener("pageshow", function () { lastWidth = 0; measure(); });
})();
