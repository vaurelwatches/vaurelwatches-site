/* ==========================================================================
   Vaurel — Anatomy of a Vaurel (about.html)
   Numbered dots on the photo, each matching a detail in the list beside it.
   Tapping or hovering a dot (or a list item) highlights both, and on phones
   shows the detail over the photo. The text itself lives in about.html.
   ========================================================================== */
(function () {
  "use strict";
  var root = document.getElementById("anatomy");
  if (!root) return;
  var dots = root.querySelectorAll("[data-anatomy]");
  var items = root.querySelectorAll("[data-anatomy-item]");
  var caption = root.querySelector("[data-anatomy-caption]");

  function show(n, fromDot) {
    dots.forEach(function (d) {
      var on = d.getAttribute("data-anatomy") === String(n);
      d.classList.toggle("is-active", on);
      d.setAttribute("aria-pressed", on ? "true" : "false");
    });
    items.forEach(function (li) { li.classList.toggle("is-active", li.getAttribute("data-anatomy-item") === String(n)); });
    var li = root.querySelector('[data-anatomy-item="' + n + '"]');
    if (caption && li) {
      caption.innerHTML = "<strong>" + li.querySelector("h3").innerHTML + "</strong> " + li.querySelector("p").innerHTML;
      caption.classList.add("is-shown");
    }
  }
  dots.forEach(function (d) {
    d.addEventListener("click", function () { show(d.getAttribute("data-anatomy"), true); });
    d.addEventListener("mouseenter", function () { show(d.getAttribute("data-anatomy"), true); });
  });
  items.forEach(function (li) {
    li.addEventListener("mouseenter", function () { show(li.getAttribute("data-anatomy-item")); });
  });
  show(1);
})();
