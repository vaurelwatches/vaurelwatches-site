/* ==========================================================================
   Vaurel — Founding Edition launch offer
   The first 50 Vaurel watches sold on the website, across the whole collection:
   $150 off every watch (men's $845, women's $795), numbered 01–50. It is ONE shared count for all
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
  discount: 150,    // dollars off the regular price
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
  // Founding prices for each collection, e.g. "$845 for men's and $795 for women's"
  function priceFor(collection) {
    var p = (window.VAUREL_PRODUCTS || []).filter(function (x) { return x.collection === collection; })[0];
    return p ? p.price : null;
  }
  var men = priceFor("men"), women = priceFor("women");
  var prices = men && women
    ? T("{men} for men\u2019s and {women} for women\u2019s", { men: money.format(t.price(men)), women: money.format(t.price(women)) })
    : men ? T("{men} for men\u2019s", { men: money.format(t.price(men)) })
    : women ? T("{women} for women\u2019s", { women: money.format(t.price(women)) }) : "";
  var left = t.remaining();
  var pct = Math.round(((f.total - left) / f.total) * 100);

  document.querySelectorAll("[data-founding-section]").forEach(function (section) {
    var body = section.querySelector("[data-founding-body]");
    body.innerHTML = t.open()
      ? '<p class="founding-lead">' + T("Vaurel begins with {total} owners. The first {total} watches, men&rsquo;s and women&rsquo;s together, are each numbered 01&ndash;{total} with a matching certificate and warranty card, at <strong>{discount} off</strong>: {prices}.", { total: f.total, discount: money.format(f.discount), prices: prices }) + "</p>" +
        '<div class="founding-meter founding-meter--wide" role="img" aria-label="' + T("{left} of {total} founding watches left", { left: left, total: f.total }) + '"><span style="width:' + pct + '%"></span></div>' +
        '<p class="founding-count">' + (left === 1 ? T("Only <strong>1</strong> founding number remaining") : T("<strong>{left}</strong> founding numbers remaining", { left: left })) + "</p>" +
        '<div class="founding-actions"><a href="collection.html" class="btn btn--solid">' + T("Reserve Yours") + '</a><a href="founding.html" class="btn">' + T("About the Founding 50") + "</a></div>"
      : '<p class="founding-lead">' + T("All {total} numbered Founding Edition watches have found their owners. Thank you for being part of the beginning.", { total: f.total }) + "</p>" +
        '<a href="collection.html" class="btn">' + T("Explore the Collection") + "</a>";
    section.hidden = false;
  });

  document.querySelectorAll("[data-founding-note]").forEach(function (note) {
    note.innerHTML = t.open()
      ? T("Be one of the first {total}: the first {total} Vaurel watches are numbered 01\u2013{total}, at {discount} off ({prices}). {left} founding numbers remaining.", { discount: money.format(f.discount), total: f.total, prices: prices, left: left })
      : T("The Founding Edition is sold out. Thank you to our first {total} owners.", { total: f.total });
    note.hidden = false;
  });
})();
