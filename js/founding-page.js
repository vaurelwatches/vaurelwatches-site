/* ==========================================================================
   Vaurel — The Founding 50 page (founding.html)
   Fills in the founding price, the count and the fifty numbered tiles from
   js/founding.js (update `sold` there as founding orders are confirmed).
   ========================================================================== */
(function () {
  "use strict";
  var t = window.VAUREL_FOUNDING_TOOLS;
  var page = document.querySelector("[data-founding-page]");
  if (!t || !page) return;
  var f = t.settings;
  var sold = Math.min(f.total, Math.max(0, f.total - t.remaining()));
  var price = function (usd) { return window.VAUREL_PRICE ? window.VAUREL_PRICE.html(usd) : "$" + usd; };

  function priceOf(collection) {
    var p = (window.VAUREL_PRODUCTS || []).filter(function (x) { return x.collection === collection; })[0];
    return p ? p.price : null;
  }
  var men = priceOf("men"), women = priceOf("women");
  var priceLine = document.querySelector("[data-founding-price]");
  if (priceLine && men && women) {
    priceLine.innerHTML = T("{discount} off: {men} for men’s and {women} for women’s, reserved for the first fifty.", {
      discount: price(f.discount), men: price(men - f.discount), women: price(women - f.discount),
    });
  }

  var tiles = document.querySelector("[data-founding-tiles]");
  var html = "";
  for (var n = 1; n <= f.total; n++) {
    var num = (n < 10 ? "0" : "") + n;
    var taken = n <= sold;
    html += '<li class="founding-tile' + (taken ? " is-taken" : "") + (n === sold + 1 && t.open() ? " is-next" : "") + '">' +
      '<span class="founding-tile-number">' + num + "</span>" +
      '<span class="visually-hidden">' + (taken ? T("reserved") : T("available")) + "</span></li>";
  }
  tiles.innerHTML = html;

  var count = document.querySelector("[data-founding-count]");
  var next = document.querySelector("[data-founding-next]");
  if (t.open()) {
    var left = t.remaining();
    count.innerHTML = left === 1 ? T("Only <strong>1</strong> founding number remaining") : T("<strong>{left}</strong> founding numbers remaining", { left: left });
    var nextNum = (sold + 1 < 10 ? "0" : "") + (sold + 1);
    next.textContent = T("The next founding owner receives Nº {n}.", { n: nextNum });
  } else {
    document.querySelector("[data-founding-heading]").textContent = T("All Fifty Have Found Their Owners");
    count.textContent = T("Thank you to our first {total} owners.", { total: f.total });
    next.textContent = "";
  }
})();
