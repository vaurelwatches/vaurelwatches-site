/* ==========================================================================
   Vaurel — watch cards and watch pages
   Builds the watch grids and the individual watch page from js/products.js.
   ========================================================================== */
(function () {
  "use strict";

  var products = window.VAUREL_PRODUCTS || [];
  var money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

  // The model's own details, then the specifications shared by its collection (js/products.js)
  function specs(product) {
    var out = {};
    var shared = (window.VAUREL_SPECS || {})[product.collection] || {};
    [product.details || {}, shared].forEach(function (group) {
      Object.keys(group).forEach(function (key) { out[key] = group[key]; });
    });
    return out;
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // How each photo angle is described to visitors (and screen readers)
  // "What's in the box" on every watch page. Add a line here when something new goes in the box.
  var IN_THE_BOX = [
    {
      icon: '<circle cx="12" cy="12" r="5.5"/><path d="M9 6.8 9.8 2.5h4.4l.8 4.3M9 17.2l.8 4.3h4.4l.8-4.3M12 9.5V12l1.6 1.2"/>',
      title: T("Vaurel {name}"),
      text: T("Your automatic watch, ready to wear"),
    },
    {
      icon: '<rect x="3" y="6" width="18" height="12" rx="1.5"/><path d="M14.5 10a3 3 0 0 1 0 4M16.8 8.5a5.5 5.5 0 0 1 0 7"/><path d="M6 10h5M6 13h3"/>',
      title: T("NFC warranty card"),
      text: T("Tap it with your phone to check your watch is genuine and <a href=\"register.html\">register it</a>"),
    },
  ];

  var ANGLE_LABELS = { front: T("front"), dial: T("dial close-up"), side: T("side and crown"), back: T("case back"), wrist: T("on the wrist") };

  function angleLabel(angle) {
    return ANGLE_LABELS[angle] || angle;
  }

  function photo(product, angle, small) {
    return window.VAUREL_ASSET("images/watches/" + product.id + "/" + angle + (small ? "-sm" : "") + ".webp?v=" + (window.VAUREL_PHOTO_VERSION || 1));
  }

  function collectionLabel(product) {
    return product.collection === "women" ? T("Women\u2019s") : T("Men\u2019s");
  }

  function pageUrl(product) {
    return "product.html?id=" + encodeURIComponent(product.id);
  }

  // The Pre-order button: js/cart.js picks it up through data-add-to-cart
  function preorderButton(product, extraClass) {
    return (
      '<button type="button" class="btn btn--solid ' + extraClass + '" data-add-to-cart' +
      ' data-id="' + escapeHtml(product.id) + '"' +
      ' data-name="' + escapeHtml(product.name) + '"' +
      ' data-variant="' + escapeHtml(collectionLabel(product)) + '"' +
      ' data-price="' + product.price + '"' +
      ' data-image="' + escapeHtml(photo(product, product.angles[0], true)) + '"' +
      ' aria-label="' + escapeHtml(T("Pre-order {name}", { name: collectionLabel(product) + " " + product.name })) + '">' + T("Pre-order") + "</button>"
    );
  }

  // A price in the visitor's currency (js/currency.js); US dollars if that's missing
  function price(usd, options) {
    return window.VAUREL_PRICE ? window.VAUREL_PRICE.html(usd, options) : money.format(usd);
  }

  /* ---------- Founding Edition (js/founding.js) ---------- */
  var founding = window.VAUREL_FOUNDING_TOOLS || { open: function () { return false; }, shown: function () { return false; } };

  function priceHtml(product, className) {
    if (!founding.open()) return '<p class="' + className + '">' + price(product.price) + "</p>";
    var now = founding.price(product.price);
    return (
      '<p class="' + className + ' price--founding">' +
        '<span class="visually-hidden">' + T("Founding price") + " </span>" + price(now) +
        ' <s class="price-regular"><span class="visually-hidden">' + T("regular price") + " </span>" + price(product.price, { approx: false }) + "</s>" +
      "</p>"
    );
  }

  // "50 founding numbers remaining" (and "Only 1 founding number remaining")
  function foundingCount(left) {
    return left === 1 ? T("Only <strong>1</strong> founding number remaining") : T("<strong>{left}</strong> founding numbers remaining", { left: left });
  }

  function foundingTag() {
    if (!founding.open()) return "";
    var f = founding.settings;
    return '<p class="founding-tag">' + T("One of the first {total} &middot; {left} left", { left: founding.remaining(), total: f.total }) + "</p>";
  }

  function foundingBox(product) {
    if (!founding.shown()) return "";
    var f = founding.settings;
    if (!founding.open()) {
      return (
        '<div class="founding-box is-sold-out">' +
          '<p class="founding-title">' + T("Founding Edition: Sold Out") + "</p>" +
          "<p>" + T("All {total} numbered Founding Edition watches have found their owners. Thank you for being part of the beginning.", { total: f.total }) + "</p>" +
        "</div>"
      );
    }
    var pct = Math.round(((f.total - founding.remaining()) / f.total) * 100);
    return (
      '<div class="founding-box">' +
        '<p class="founding-title">' + T("Be One of the First {total}", { total: f.total }) + "</p>" +
        "<p>" + T("Vaurel begins with {total} owners. The first {total} watches, men&rsquo;s and women&rsquo;s together, are each numbered 01&ndash;{total} with a matching certificate and warranty card, at the founding price of {price}. Up to {perOrder} per order.", { total: f.total, price: price(founding.price(product.price)), perOrder: f.perOrder }) + "</p>" +
        '<div class="founding-meter" role="img" aria-label="' + escapeHtml(T("{left} of {total} founding watches left", { left: founding.remaining(), total: f.total })) + '"><span style="width:' + pct + '%"></span></div>' +
        '<p class="founding-count">' + foundingCount(founding.remaining()) + "</p>" +
        '<a href="founding.html" class="founding-more">' + T("About the Founding 50") + "</a>" +
      "</div>"
    );
  }

  // Star rating line, shown only once a watch has approved reviews (js/reviews.js)
  function ratingLine(product, linked) {
    var tools = window.VAUREL_REVIEW_TOOLS;
    var s = tools ? tools.summary(product.id) : { count: 0 };
    // On the watch page: the rating (once there are reviews) and "Write a review", which opens the form below
    if (linked) {
      var pen = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false"><path d="M4 20h4l10-10-4-4L4 16z M13.5 6.5l4 4" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';
      var summary = s.count
        ? '<a href="#reviews" class="rating-count">' + tools.stars(s.average, 14, s.count === 1 ? T("Rated {average} out of 5, 1 review", { average: s.average }) : T("Rated {average} out of 5, {count} reviews", { average: s.average, count: s.count })) +
          ' <span aria-hidden="true">' + (s.count === 1 ? T("1 review") : T("{n} reviews", { n: s.count })) + "</span></a>"
        : '<a href="#reviews" class="rating-count">' + T("Reviews") + "</a>";
      return '<p class="rating-line rating-line--write">' + summary + '<a href="#reviews" class="rating-write" data-write-review>' + pen + T("Write a review") + "</a></p>";
    }
    // On watch cards: the stars, only once a watch has reviews
    if (!s.count) return "";
    var label = s.count === 1 ? T("Rated {average} out of 5, 1 review", { average: s.average }) : T("Rated {average} out of 5, {count} reviews", { average: s.average, count: s.count });
    return '<p class="rating-line">' + tools.stars(s.average, 13, label) +
      '<span class="rating-count" aria-hidden="true">' + s.average.toFixed(1) + " (" + s.count + ")</span></p>";
  }

  /* ---------- Colour swatches and His & Hers (watch page) ---------- */
  // Swatches show each dial colour in a ring of its case colour (rose gold or steel); tapping one opens that watch.
  // His & Hers: the watch with the same name in the other collection. Dial colours match "Dial" in js/products.js:
  var DIAL_COLOURS = { Green: "#1e4636", Blue: "#1c2a4b", Black: "#131313", Silver: "#cfd2d6", Brown: "#4c2f1f", Ivory: "#ede4d4", "Rose pink": "#e2b0a8" };
  function caseTone(p) { return /rose gold/i.test((p.details || {}).Case || "") ? "rose" : "steel"; }
  function sameCollection(product) { return products.filter(function (p) { return p.collection === product.collection; }); }
  function swatchesHtml(product) {
    var list = sameCollection(product);
    if (list.length < 2) return "";
    return (
      '<div class="swatches">' +
        '<p class="swatches-label">' + T("Colour") + ': <span>' + escapeHtml(product.name) + "</span></p>" +
        "<ul>" + list.map(function (p) {
          var current = p.id === product.id;
          var inner = '<span class="swatch-dial" style="background:' + (DIAL_COLOURS[(p.details || {}).Dial] || "#333") + '"></span>';
          return '<li><a href="' + pageUrl(p) + '" class="swatch swatch--' + caseTone(p) + (current ? " is-current" : "") + '"' +
            (current ? ' aria-current="true"' : "") + ' title="' + escapeHtml(p.name) + '" aria-label="' + escapeHtml(T("{name}, {case} case", { name: p.name, case: caseTone(p) === "rose" ? T("rose gold-tone") : T("steel") })) + '">' + inner + "</a></li>";
        }).join("") + "</ul>" +
      "</div>"
    );
  }
  function pairOf(product) {
    return products.filter(function (p) { return p.collection !== product.collection && p.name === product.name; })[0] || null;
  }
  function pairHtml(product) {
    var match = pairOf(product);
    if (!match) return "";
    var total = (founding.open() ? founding.price(product.price) + founding.price(match.price) : product.price + match.price);
    return (
      '<div class="pair-box">' +
        '<p class="pair-eyebrow">' + T("His &amp; Hers") + "</p>" +
        '<a href="' + pageUrl(match) + '" class="pair-link">' +
          '<img src="' + photo(match, match.angles[0], true) + '" alt="" width="80" height="100" loading="lazy">' +
          "<span>" +
            '<span class="pair-title">' + (match.collection === "women" ? T("The matching women’s {name}", { name: escapeHtml(match.name) }) : T("The matching men’s {name}", { name: escapeHtml(match.name) })) + "</span>" +
            '<span class="pair-price">' + price(founding.open() ? founding.price(match.price) : match.price) + "</span>" +
          "</span>" +
        "</a>" +
        '<p class="pair-total">' + T("Together {price}", { price: price(total) }) + "</p>" +
        '<button type="button" class="btn pair-btn" data-pair="' + product.id + "," + match.id + '">' + T("Pre-order the Pair") + "</button>" +
      "</div>"
    );
  }
  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("[data-pair]");
    if (!btn || !window.VAUREL_CART) return;
    btn.getAttribute("data-pair").split(",").forEach(function (id) {
      var p = products.filter(function (x) { return x.id === id; })[0];
      if (p) window.VAUREL_CART.add({ id: p.id, name: p.name, variant: collectionLabel(p), price: p.price, image: photo(p, p.angles[0], true) });
    });
    window.VAUREL_CART.open();
  });

  // Heart button (js/wishlist.js)
  function wishButton(id, extraClass, withLabel) {
    return window.VAUREL_WISHLIST ? window.VAUREL_WISHLIST.button(id, extraClass, withLabel) : "";
  }

  // "Try It On" with the camera (tryon.html, js/tryon.js)
  function tryonLink(product, extraClass) {
    return '<a href="tryon.html?id=' + encodeURIComponent(product.id) + '" class="btn ' + extraClass + '"' +
      ' aria-label="' + escapeHtml(T("Try It On: {name}", { name: collectionLabel(product) + " " + product.name })) + '">' +
      '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M3 8h3l2-2.5h8L18 8h3v11H3z"/><circle cx="12" cy="13" r="4"/></svg>' +
      "<span>" + T("Try It On") + "</span></a>";
  }

  function cardHtml(product, headingTag) {
    var name = escapeHtml(product.name);
    var url = pageUrl(product);
    return (
      '<article class="product">' +
        wishButton(product.id, "wish-btn--card", false) +
        '<a href="' + url + '" class="product-link">' +
          '<div class="product-image">' +
            '<img src="' + photo(product, product.angles[0], true) + '"' +
            ' srcset="' + photo(product, product.angles[0], true) + " 560w, " + photo(product, product.angles[0], false) + ' 1122w"' +
            ' sizes="(max-width: 600px) 92vw, (max-width: 960px) 46vw, 380px"' +
            ' alt="' + escapeHtml(T("{collection} {name} watch", { collection: collectionLabel(product), name: product.name })) + '" width="560" height="700" loading="lazy">' +
          "</div>" +
        "</a>" +
        '<div class="product-info">' +
          '<span class="product-tag">' + escapeHtml(collectionLabel(product)) + " &middot; " + escapeHtml(T(product.type)) + "</span>" +
          "<" + headingTag + ' class="product-name"><a href="' + url + '">' + name + "</a></" + headingTag + ">" +
          ratingLine(product, false) +
          priceHtml(product, "product-price") +
          foundingTag() +
          preorderButton(product, "product-btn") +
          tryonLink(product, "tryon-link product-tryon") +
        "</div>" +
      "</article>"
    );
  }

  // My wishlist, or a wishlist someone shared (wishlist.html?share=id1,id2)
  function sharedIds() {
    var share = new URLSearchParams(location.search).get("share");
    return share ? share.split(",").map(function (s) { return s.trim(); }).filter(Boolean) : null;
  }
  function wishlistWatches() {
    var ids = sharedIds() || (window.VAUREL_WISHLIST ? window.VAUREL_WISHLIST.ids() : []);
    return ids.map(function (id) { return products.filter(function (p) { return p.id === id; })[0]; }).filter(Boolean);
  }

  /* ---------- Grids: <div data-product-grid="men|women|featured|related"> ---------- */
  function fillGrids(current) {
    document.querySelectorAll("[data-product-grid]").forEach(function (grid) {
      var which = grid.getAttribute("data-product-grid");
      var list;
      if (which === "featured") list = products.filter(function (p) { return p.featured; })
        .sort(function (a, b) { return Number(a.featured) - Number(b.featured); }).slice(0, 3);
      else if (which === "wishlist") list = wishlistWatches();
      else if (which === "related") list = products.filter(function (p) { return current && p.id !== current.id && p.collection === current.collection; }).slice(0, 3);
      else list = products.filter(function (p) { return p.collection === which; });

      grid.innerHTML = list.map(function (p) { return cardHtml(p, grid.getAttribute("data-heading") || "h3"); }).join("");
      if (which === "related" && !list.length) grid.closest("section").hidden = true;

      // Hide a section that has no watches yet, and show its "coming soon" note instead
      var section = grid.closest("[data-collection-section]");
      if (section) {
        var empty = section.querySelector("[data-collection-empty]");
        grid.hidden = list.length === 0;
        if (empty) empty.hidden = list.length > 0;
      }
    });
  }

  /* ---------- Watch page (product.html?id=...) ---------- */
  function renderProductPage() {
    var root = document.getElementById("product-page");
    if (!root) return null;

    var id = new URLSearchParams(window.location.search).get("id");
    var product = products.filter(function (p) { return p.id === id; })[0];
    if (!product) {
      document.getElementById("product-missing").hidden = false;
      return null;
    }

    var name = escapeHtml(product.name);
    var label = collectionLabel(product);
    // The language links in the head point to this same watch in each language
    document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(function (l) {
      l.href = l.href.split("?")[0] + "?id=" + encodeURIComponent(product.id);
    });
    document.title = T("{name}, {collection} | Vaurel", { name: product.name, collection: label });

    var slides = product.angles.map(function (angle, i) {
      return (
        '<div class="gallery-slide">' +
          '<img src="' + photo(product, angle, false) + '" alt="' + escapeHtml(T("{collection} {name}, {view}", { collection: label, name: product.name, view: angleLabel(angle) })) + '"' +
          ' width="1122" height="1402"' + (i === 0 ? ' fetchpriority="high"' : ' loading="lazy"') + ">" +
        "</div>"
      );
    }).join("");

    var thumbs = product.angles.length < 2 ? "" :
      '<div class="gallery-thumbs" role="group" aria-label="' + escapeHtml(T("Choose a view")) + '">' +
        product.angles.map(function (angle, i) {
          return (
            '<button type="button" class="gallery-thumb' + (i === 0 ? " is-active" : "") + '" data-slide="' + i + '"' +
            ' aria-label="' + escapeHtml(T("Show {view}", { view: angleLabel(angle) })) + '"' + (i === 0 ? ' aria-current="true"' : "") + ">" +
              '<img src="' + photo(product, angle, true) + '" alt="" width="112" height="140" loading="lazy">' +
            "</button>"
          );
        }).join("") +
      "</div>";

    var allSpecs = specs(product);
    var details = Object.keys(allSpecs).map(function (key) {
      return "<div><dt>" + escapeHtml(T(key)) + "</dt><dd>" + escapeHtml(T(allSpecs[key])) + "</dd></div>";
    }).join("");

    var boxItems = IN_THE_BOX.slice();
    if (founding.open()) {
      boxItems.push({
        icon: '<path d="M5 3.5h14v13H5z"/><path d="M8 7.5h8M8 10.5h8M8 13.5h4"/><circle cx="16.5" cy="17.5" r="2.5"/><path d="m15 19.5-.8 2.5 2.3-1 2.3 1-.8-2.5"/>',
        title: T("Numbered Founding Edition certificate"),
        text: T("For the first {total} watches: your watch&rsquo;s number, 01&ndash;{total}", { total: founding.settings.total }),
      });
    }

    var inTheBox =
      '<section class="in-the-box" aria-labelledby="in-the-box-title">' +
        '<h2 id="in-the-box-title">' + T("What&rsquo;s in the Box") + "</h2>" +
        "<ul>" +
          boxItems.map(function (item) {
            return (
              '<li><svg class="icon" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false">' + item.icon + "</svg>" +
              "<div><strong>" + item.title.replace("{name}", name) + "</strong><span>" + item.text + "</span></div></li>"
            );
          }).join("") +
        "</ul>" +
      "</section>";

    root.innerHTML =
      '<nav class="breadcrumb" aria-label="' + escapeHtml(T("Breadcrumb")) + '">' +
        '<a href="collection.html">' + T("Collection") + '</a><span aria-hidden="true">/</span>' +
        '<a href="' + product.collection + '.html">' + label + '</a><span aria-hidden="true">/</span>' +
        '<span aria-current="page">' + name + "</span>" +
      "</nav>" +
      '<div class="product-detail">' +
        '<div class="gallery">' +
          '<div class="gallery-track" tabindex="0" aria-label="' + escapeHtml(T("{name} photos", { name: product.name })) + '">' + slides + "</div>" +
          thumbs +
        "</div>" +
        '<div class="product-summary">' +
          '<span class="eyebrow">' + label + " &middot; " + escapeHtml(T(product.type)) + "</span>" +
          "<h1>" + name + "</h1>" +
          ratingLine(product, true) +
          priceHtml(product, "product-detail-price") +
          swatchesHtml(product) +
          '<p class="currency-note" data-currency-note hidden></p>' +
          foundingBox(product) +
          '<p class="product-description">' + escapeHtml(T(product.description || "")) + "</p>" +
          preorderButton(product, "product-detail-btn") +
          wishButton(product.id, "wish-btn--wide btn", true) +
          tryonLink(product, "tryon-link") +
          pairHtml(product) +
          '<ul class="product-perks">' +
            '<li><svg class="icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M2.5 6.5h11v9h-11z"/><path d="M13.5 9.5h4l3 3v3h-7z"/><circle cx="6.5" cy="17" r="1.8"/><circle cx="17" cy="17" r="1.8"/></svg><a href="warranty.html#shipping">' + T("Free worldwide shipping") + "</a></li>" +
            '<li><svg class="icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M12 3.2 5 6v5.5c0 4.3 2.9 7.9 7 9.3 4.1-1.4 7-5 7-9.3V6z"/><path d="m9 12 2.2 2.2L15.2 10"/></svg><a href="warranty.html#warranty">' + T("2-year warranty") + "</a></li>" +
            '<li><svg class="icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M4 9h11a5 5 0 0 1 0 10H9"/><path d="M8 5 4 9l4 4"/></svg><a href="returns.html">' + T("14-day returns") + "</a></li>" +
            '<li><svg class="icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><rect x="4" y="9" width="16" height="11" rx="1"/><path d="M3 9h18M12 9v11M12 9c-1.5-3-5-4-5-1.5S10 9 12 9zm0 0c1.5-3 5-4 5-1.5S14 9 12 9z"/></svg><span>' + T("Complimentary gift wrapping") + "</span></li>" +
          '</ul>' +
          '<p class="bag-note" data-shopify-html="' + escapeHtml(T("Pre-order: pay securely at checkout to reserve your watch. We&rsquo;ll email your estimated ship date, and you can cancel any time before it ships for a full refund.")) + '">' + T("Pre-order: no payment is taken today. We will confirm availability and payment with you by email.") + "</p>" +
          '<p class="product-tools">' +
            '<a href="size-guide.html">' + T("See it on your wrist") + "</a>" +
            '<a href="compare.html?ids=' + encodeURIComponent(product.id) + '">' + T("Compare watches") + "</a>" +
            '<a href="about.html#anatomy">' + T("Anatomy of a Vaurel") + "</a>" +
          "</p>" +
          '<p class="product-faq-link">' + T("Questions about sizing, water resistance or delivery? <a href=\"faq.html\">Read our FAQ</a>") + "</p>" +
          (details ? '<dl class="spec-list">' + details + "</dl>" : "") +
          inTheBox +
        "</div>" +
      "</div>";

    // Highlight "Shop Men" or "Shop Women" in the menu
    var navLink = document.querySelector('.nav-list a[href="' + product.collection + '.html"]');
    if (navLink) navLink.setAttribute("aria-current", "page");

    setUpGallery(root);
    if (window.VAUREL_SHOPIFY_CHECKOUT) window.VAUREL_SHOPIFY_CHECKOUT.swapWording();
    return product;
  }

  // Swipe on phones (scroll-snap); thumbnails jump to a view and follow along
  function setUpGallery(root) {
    var track = root.querySelector(".gallery-track");
    var thumbs = root.querySelectorAll(".gallery-thumb");
    if (!track || !thumbs.length) return;

    thumbs.forEach(function (thumb) {
      thumb.addEventListener("click", function () {
        var i = Number(thumb.dataset.slide);
        track.scrollTo({ left: i * track.clientWidth, behavior: "smooth" });
      });
    });

    var ticking = false;
    track.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        var current = Math.round(track.scrollLeft / track.clientWidth);
        thumbs.forEach(function (thumb, i) {
          thumb.classList.toggle("is-active", i === current);
          if (i === current) thumb.setAttribute("aria-current", "true");
          else thumb.removeAttribute("aria-current");
        });
        ticking = false;
      });
    });
  }

  // Sticky Pre-order bar on phones and tablets: appears once the main Pre-order button scrolls away
  function setUpStickyBar(product) {
    var mainBtn = document.querySelector(".product-detail-btn");
    if (!product || !mainBtn || !("IntersectionObserver" in window)) return;
    var name = escapeHtml(product.name);
    var bar = document.createElement("div");
    bar.className = "sticky-buy";
    bar.setAttribute("aria-hidden", "true");
    bar.innerHTML =
      '<img src="' + photo(product, product.angles[0], true) + '" alt="" width="56" height="70">' +
      '<div class="sticky-buy-info">' +
        '<p class="sticky-buy-label">' + escapeHtml(collectionLabel(product)) + "</p>" +
        '<p class="sticky-buy-name">' + name + "</p>" +
        '<p class="sticky-buy-price">' + price(founding.open() ? founding.price(product.price) : product.price) +
          (founding.open() ? ' <s class="price-regular">' + price(product.price, { approx: false }) + "</s>" : "") + "</p>" +
      "</div>" +
      preorderButton(product, "sticky-buy-btn");
    document.body.appendChild(bar);

    var mainVisible = true, footerVisible = false;
    function update() {
      var show = !mainVisible && !footerVisible && !document.body.classList.contains("bag-open") && !document.body.classList.contains("welcome-open");
      bar.classList.toggle("is-shown", show);
      bar.setAttribute("aria-hidden", show ? "false" : "true");
      bar.querySelectorAll("button").forEach(function (b) { b.tabIndex = show ? 0 : -1; });
    }
    new IntersectionObserver(function (entries) {
      mainVisible = entries[0].isIntersecting || entries[0].boundingClientRect.top > 0;
      update();
    }).observe(mainBtn);
    var footer = document.querySelector(".site-footer");
    if (footer) new IntersectionObserver(function (entries) { footerVisible = entries[0].isIntersecting; update(); }).observe(footer);
    new MutationObserver(update).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    update();
  }

  var current = renderProductPage();
  fillGrids(current);
  setUpStickyBar(current);
  window.VAUREL_SHOP = {
    specs: specs,
    refresh: function () { fillGrids(current); },
    wishlistWatches: wishlistWatches,
    sharedIds: sharedIds,
    // For the Gift Guide
    find: function (id) { return products.filter(function (p) { return p.id === id; })[0]; },
    cardHtml: cardHtml,
    price: price,
    photo: photo,
    label: collectionLabel,
    url: pageUrl,
    foundingPrice: function (p) { return founding.open() ? founding.price(p.price) : p.price; },
  };
})();
