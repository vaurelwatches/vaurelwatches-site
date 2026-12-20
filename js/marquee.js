/* ==========================================================================
   Vaurel — moving banner (Home page)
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
})();
