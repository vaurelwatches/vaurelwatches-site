/* ==========================================================================
   Vaurel — Gift Guide (gift-guide.html)
   Choose which watches appear in each part of the guide. Watch ids are the
   ones in js/products.js. Then raise the ?v= number on every page.
   ========================================================================== */
window.VAUREL_GIFT_GUIDE = {
  forHim: ["mens-espresso-brown", "mens-obsidian-black", "mens-silver-ivory"],
  forHer: ["womens-blush-ivory", "womens-rose-pink", "womens-midnight-blue"],

  // His & Hers: the same colour in the men's and women's collections
  pairs: [
    ["mens-emerald-green", "womens-emerald-green"],
    ["mens-midnight-blue", "womens-midnight-blue"],
    ["mens-espresso-brown", "womens-espresso-brown"],
  ],

  occasions: [
    { id: "anniversary", title: T("Anniversary"), line: T("Time, shared."),
      text: T("Mark the years together with a watch made to be worn every day. Add a handwritten note to say the rest."),
      picks: ["womens-rose-pink", "mens-obsidian-black", "womens-blush-ivory"] },
    { id: "wedding", title: T("Wedding &amp; Engagement"), line: T("For the start of forever."),
      text: T("A gift for the couple, or from the bride or groom on the day. Our His &amp; Hers pairs were made for this."),
      picks: ["mens-silver-ivory", "womens-blush-ivory", "mens-midnight-blue"] },
    { id: "milestones", title: T("Graduation &amp; Milestones"), line: T("A first fine watch."),
      text: T("For a new chapter: a graduation, a first job, a promotion. Something to wear for years and remember the moment by."),
      picks: ["mens-espresso-brown", "womens-midnight-blue", "mens-emerald-green"] },
    { id: "birthday", title: T("Birthday"), line: T("Another year, beautifully kept."),
      text: T("A birthday gift that lasts far beyond the day, wrapped and ready, at no extra cost."),
      picks: ["womens-emerald-green", "mens-obsidian-black", "womens-rose-pink"] },
  ],

  // A seasonal edit. Change the season and picks, or set active: false to hide it.
  seasonal: {
    active: true,
    title: T("The Winter Edit"),
    short: T("Winter Edit"),   // for the menu at the top of the guide
    text: T("Deep, rich tones for the colder months: espresso brown, midnight blue and emerald green, on genuine leather straps."),
    picks: ["mens-espresso-brown", "womens-midnight-blue", "mens-emerald-green", "womens-espresso-brown"],
  },
};

(function () {
  "use strict";
  var guide = window.VAUREL_GIFT_GUIDE;
  var shop = window.VAUREL_SHOP;
  if (!guide || !shop || !document.getElementById("gift-guide")) return;

  function watches(ids) { return (ids || []).map(shop.find).filter(Boolean); }
  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function fill(id, html) { var el = document.getElementById(id); if (el) el.innerHTML = html; }

  // For Him / For Her: the shop's watch cards
  fill("gift-him", watches(guide.forHim).map(function (p) { return shop.cardHtml(p, "h3"); }).join(""));
  fill("gift-her", watches(guide.forHer).map(function (p) { return shop.cardHtml(p, "h3"); }).join(""));

  // Small cards for occasions and the seasonal edit
  function mini(p) {
    return (
      '<a class="gift-mini" href="' + shop.url(p) + '">' +
        '<img src="' + shop.photo(p, p.angles[0], true) + '" alt="" width="560" height="700" loading="lazy">' +
        '<span class="gift-mini-label">' + shop.label(p) + "</span>" +
        '<span class="gift-mini-name">' + esc(p.name) + "</span>" +
        '<span class="gift-mini-price">' + shop.price(shop.foundingPrice(p)) + "</span>" +
      "</a>"
    );
  }

  // His & Hers pairs
  fill("gift-pairs", guide.pairs.map(function (pair) {
    var ps = watches(pair);
    if (ps.length !== 2) return "";
    var total = shop.foundingPrice(ps[0]) + shop.foundingPrice(ps[1]);
    return (
      '<article class="gift-pair">' +
        '<div class="gift-pair-photos">' + ps.map(function (p) {
          return '<a href="' + shop.url(p) + '" aria-label="' + esc(shop.label(p) + " " + p.name) + '"><img src="' + shop.photo(p, p.angles[0], true) + '" alt="" width="560" height="700" loading="lazy"></a>';
        }).join("") + "</div>" +
        '<div class="gift-pair-info">' +
          "<h3>" + T("{name} for Him &amp; Her", { name: esc(ps[0].name) }) + "</h3>" +
          '<p class="gift-pair-prices">' + ps.map(function (p) { return shop.label(p) + " " + shop.price(shop.foundingPrice(p)); }).join(" &middot; ") + "</p>" +
          '<p class="gift-pair-total">' + T("Together {price}", { price: shop.price(total) }) + "</p>" +
          '<button type="button" class="btn btn--solid" data-add-pair="' + pair.join(",") + '">' + T("Pre-order the Pair") + "</button>" +
        "</div>" +
      "</article>"
    );
  }).join(""));

  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("[data-add-pair]");
    if (!btn || !window.VAUREL_CART) return;
    watches(btn.getAttribute("data-add-pair").split(",")).forEach(function (p) {
      window.VAUREL_CART.add({ id: p.id, name: p.name, variant: shop.label(p), price: p.price, image: shop.photo(p, p.angles[0], true) });
    });
    window.VAUREL_CART.open();
  });

  // Occasions
  fill("gift-occasions", guide.occasions.map(function (o) {
    return (
      '<section class="gift-occasion" id="' + esc(o.id) + '" aria-labelledby="' + esc(o.id) + '-title">' +
        '<div class="gift-occasion-text">' +
          '<h3 id="' + esc(o.id) + '-title">' + o.title + "</h3>" +
          '<p class="gift-occasion-line">' + o.line + "</p>" +
          "<p>" + o.text + "</p>" +
        "</div>" +
        '<div class="gift-minis">' + watches(o.picks).map(mini).join("") + "</div>" +
      "</section>"
    );
  }).join(""));

  // Seasonal edit
  var season = document.getElementById("seasonal");
  if (season) {
    if (!guide.seasonal || !guide.seasonal.active) {
      season.hidden = true;
      document.querySelectorAll('a[href="#seasonal"]').forEach(function (a) { a.hidden = true; });
    } else {
      season.querySelector("[data-season-title]").innerHTML = guide.seasonal.title;
      season.querySelector("[data-season-text]").innerHTML = guide.seasonal.text;
      season.querySelector("[data-season-picks]").innerHTML = watches(guide.seasonal.picks).map(mini).join("");
      document.querySelectorAll('a[href="#seasonal"]').forEach(function (a) { a.innerHTML = guide.seasonal.short || guide.seasonal.title; });
    }
  }
  if (window.VAUREL_WISHLIST) window.VAUREL_WISHLIST.paint();
})();
