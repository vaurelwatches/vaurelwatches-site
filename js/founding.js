/* ==========================================================================
   Vaurel — Founding Edition launch offer
   The first 50 Vaurel watches sold on the website, across the whole collection:
   $200 off every watch (men's $1,295, women's $1,195), numbered 01–50. It is ONE shared count for all
   models: every single watch sold counts as 1 (an order of 2 watches uses 2).

   AFTER EACH CONFIRMED FOUNDING ORDER: raise `sold` by the number of founding
   watches in it, then raise the ?v= number on every page. The website shows
   "X of 50 left" from this number, so keep it true: it must always match real
   orders. When sold reaches 50 the offer ends by itself and the site shows
   "Sold out". To remove the offer from the site completely, set active: false.
   ========================================================================== */
window.VAUREL_FOUNDING = {
  active: true,     // false hides the offer everywhere
  total: 50,        // founding watches in total, all models together
  sold: 0,          // founding watches sold so far, all models: UPDATE THIS
  discount: 200,    // dollars off the regular price
  perOrder: 2,      // most founding watches in one order
};

/* ---------- Helpers (no need to edit) ---------- */
window.VAUREL_FOUNDING_TOOLS = (function () {
  "use strict";
  var f = window.VAUREL_FOUNDING || { active: false };
  function remaining() { return Math.max(0, (f.total || 0) - (f.sold || 0)); }
  function shown() { return !!f.active; }                 // show the offer (or "sold out")
  function open() { return !!f.active && remaining() > 0; } // founding price available
  function price(regular) { return open() ? regular - f.discount : regular; }
  // How many watches in a bag of `count` get the founding price, and the total off
  function forBag(count) {
    var n = open() ? Math.min(count, f.perOrder || count, remaining()) : 0;
    return { watches: n, off: n * f.discount };
  }
  return { settings: f, remaining: remaining, shown: shown, open: open, price: price, forBag: forBag };
})();

/* ---------- Home page section and shop page note ---------- */
(function () {
  "use strict";
  var t = window.VAUREL_FOUNDING_TOOLS;
  if (!t || !t.shown()) return;
  var f = t.settings;
  var money = { format: function (usd) {
    return window.VAUREL_PRICE ? window.VAUREL_PRICE.html(usd) : "$" + Number(usd).toLocaleString("en-US");
  } };
  // Founding prices for each collection, e.g. "$1,295 for men's and $1,195 for women's"
  function priceFor(collection) {
    var p = (window.VAUREL_PRODUCTS || []).filter(function (x) { return x.collection === collection; })[0];
    return p ? p.price : null;
  }
  var men = priceFor("men"), women = priceFor("women");
  var prices = [men ? money.format(t.price(men)) + " for men\u2019s" : "", women ? money.format(t.price(women)) + " for women\u2019s" : ""]
    .filter(Boolean).join(" and ");
  var left = t.remaining();
  var pct = Math.round(((f.total - left) / f.total) * 100);

  document.querySelectorAll("[data-founding-section]").forEach(function (section) {
    var body = section.querySelector("[data-founding-body]");
    body.innerHTML = t.open()
      ? '<p class="founding-lead">The first ' + f.total + " Vaurel watches sold, across the whole collection, are numbered 01&ndash;" + f.total +
          ", each with a numbered certificate and warranty card, at a founding price of <strong>" + money.format(f.discount) +
          " off</strong>: " + prices + ".</p>" +
        '<div class="founding-meter founding-meter--wide" role="img" aria-label="' + left + " of " + f.total + ' founding watches left"><span style="width:' + pct + '%"></span></div>' +
        '<p class="founding-count"><strong>' + left + " of " + f.total + "</strong> left in the collection</p>" +
        '<a href="collection.html" class="btn btn--solid">Reserve Yours</a>'
      : '<p class="founding-lead">All ' + f.total + " numbered Founding Edition watches have found their owners. Thank you for being part of the beginning.</p>" +
        '<a href="collection.html" class="btn">Explore the Collection</a>';
    section.hidden = false;
  });

  document.querySelectorAll("[data-founding-note]").forEach(function (note) {
    note.innerHTML = t.open()
      ? "Founding Edition: " + money.format(f.discount) + " off the first " + f.total + " watches sold across the collection (" + prices + "), numbered 01\u2013" + f.total + ". " + left + " of " + f.total + " left."
      : "The Founding Edition is sold out. Thank you to our first " + f.total + " owners.";
    note.hidden = false;
  });
})();
