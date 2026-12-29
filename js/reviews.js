/* ==========================================================================
   Vaurel — approved customer reviews
   Reviews appear on the website only once they are added to this list.

   To publish a review, copy one block below, fill it in, and raise the ?v=
   number on every page. Publish every genuine review, good or bad: you may
   leave out only spam, offensive content or reviews that aren't about the watch.

     {
       watch: "mens-emerald-green",   // the watch id, as in js/products.js
       rating: 5,                     // 1 to 5 stars
       title: "Better in person",
       text: "The review, exactly as the customer wrote it.",
       name: "James R.",              // first name and last initial
       country: "United States",      // optional
       date: "2027-01-15",            // date it was written, YYYY-MM-DD
       verified: true,                // true only if their serial and code checked out
       reply: "",                     // optional reply from Vaurel
     },
   ========================================================================== */
window.VAUREL_REVIEWS = [
];

/* ---------- Helpers used by the watch cards and pages (no need to edit) ---------- */
window.VAUREL_REVIEW_TOOLS = (function () {
  "use strict";

  function forWatch(id) {
    return (window.VAUREL_REVIEWS || []).filter(function (r) {
      return r && r.watch === id && r.rating >= 1 && r.rating <= 5;
    });
  }

  function summary(id) {
    var list = forWatch(id);
    var total = list.reduce(function (sum, r) { return sum + Number(r.rating); }, 0);
    return { count: list.length, average: list.length ? Math.round((total / list.length) * 10) / 10 : 0, reviews: list };
  }

  var STAR = '<path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/>';

  function row(size) {
    var one = '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true" focusable="false">' + STAR + "</svg>";
    return one + one + one + one + one;
  }

  // Five stars, filled to the rating (e.g. 4.5 fills four and a half)
  function stars(rating, size, label) {
    size = size || 16;
    var pct = Math.max(0, Math.min(100, (Number(rating) / 5) * 100));
    return (
      '<span class="stars" role="img" aria-label="' + (label || T("{rating} out of 5 stars", { rating: rating })) + '">' +
        '<span class="stars-empty">' + row(size) + "</span>" +
        '<span class="stars-fill" style="width:' + pct + '%">' + row(size) + "</span>" +
      "</span>"
    );
  }

  return { forWatch: forWatch, summary: summary, stars: stars };
})();
