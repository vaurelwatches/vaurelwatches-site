/* ==========================================================================
   Vaurel — shopping bag
   Keeps the bag in the visitor's browser (localStorage), shows it in a
   slide-out panel, and sends the finished pre-order to you by email.
   ========================================================================== */
(function () {
  "use strict";

  var STORAGE_KEY = "vaurel-bag";
  var ORDER_EMAIL = "vaurelwatches@gmail.com"; // Where pre-orders are sent
  var money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

  /* ---------- Storage ---------- */
  function load() {
    try {
      var data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch (e) { /* private mode: bag lasts for this page only */ }
  }

  // Keep saved bags in line with js/products.js: drop watches that no longer
  // exist and pick up any new name, price or photo.
  function syncWithCatalogue(list) {
    var catalogue = window.VAUREL_PRODUCTS;
    if (!catalogue) return list;
    return list.reduce(function (kept, item) {
      var product = catalogue.filter(function (p) { return p.id === item.id; })[0];
      if (product) {
        kept.push({
          id: product.id,
          name: product.name,
          variant: product.collection === "women" ? "Women\u2019s" : "Men\u2019s",
          price: product.price,
          image: "images/watches/" + product.id + "/" + product.angles[0] + "-sm.webp?v=" + (window.VAUREL_PHOTO_VERSION || 1),
          qty: item.qty
        });
      }
      return kept;
    }, []);
  }

  var items = syncWithCatalogue(load());

  /* ---------- Bag actions ---------- */
  function find(id) {
    for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i];
    return null;
  }

  function add(product) {
    var existing = find(product.id);
    if (existing) existing.qty += 1;
    else items.push({ id: product.id, name: product.name, variant: product.variant, price: product.price, image: product.image, qty: 1 });
    items = syncWithCatalogue(items); // English labels and plain photo paths, whatever the page language
    commit();
  }

  function setQty(id, qty) {
    var item = find(id);
    if (!item) return;
    if (qty < 1) return remove(id);
    item.qty = Math.min(qty, 10);
    commit();
  }

  function remove(id) {
    items = items.filter(function (item) { return item.id !== id; });
    commit();
  }

  function clear() {
    items = [];
    commit();
  }

  function count() {
    return items.reduce(function (sum, item) { return sum + item.qty; }, 0);
  }

  function subtotal() {
    return items.reduce(function (sum, item) { return sum + item.price * item.qty; }, 0);
  }

  // Founding Edition discount for the watches in the bag (js/founding.js)
  function foundingOff() {
    var t = window.VAUREL_FOUNDING_TOOLS;
    return t ? t.forBag(count()) : { watches: 0, off: 0 };
  }

  // Prices on screen follow the visitor's currency (js/currency.js); emails stay in US dollars
  function showPrice(usd, minus) {
    return window.VAUREL_PRICE ? window.VAUREL_PRICE.html(usd, { minus: minus }) : (minus ? "\u2212" : "") + money.format(usd);
  }
  function setPrice(el, usd, minus) {
    el.innerHTML = showPrice(usd, minus);
  }

  function commit() {
    save();
    render();
  }

  // The website language the customer used, for the order email (empty for English)
  function pageLanguage() {
    var names = { fr: "French", es: "Spanish", ar: "Arabic" };
    return names[(window.VAUREL_LANGUAGE || {}).lang] || "";
  }

  /* ---------- Rendering ---------- */
  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function itemHtml(item) {
    var name = escapeHtml(item.name);
    return (
      '<li class="bag-item" data-id="' + escapeHtml(item.id) + '">' +
        '<img src="' + escapeHtml(window.VAUREL_ASSET(item.image)) + '" alt="" width="80" height="100">' +
        '<div class="bag-item-info">' +
          '<p class="bag-item-name">' + name + "</p>" +
          (item.variant ? '<p class="bag-item-variant">' + escapeHtml(T(item.variant)) + "</p>" : "") +
          '<p class="bag-item-price">' + showPrice(item.price) + "</p>" +
          '<div class="qty">' +
            '<button type="button" data-qty="-1" aria-label="' + escapeHtml(T("Decrease quantity of {name}", { name: item.name })) + '">&minus;</button>' +
            '<span aria-label="' + escapeHtml(T("Quantity")) + '">' + item.qty + "</span>" +
            '<button type="button" data-qty="1" aria-label="' + escapeHtml(T("Increase quantity of {name}", { name: item.name })) + '">+</button>' +
          "</div>" +
        "</div>" +
        '<button type="button" class="bag-item-remove" data-remove aria-label="' + escapeHtml(T("Remove {name} from bag", { name: item.name })) + '">' + T("Remove") + "</button>" +
      "</li>"
    );
  }

  function render() {
    var n = count();
    var empty = n === 0;

    document.querySelectorAll("[data-cart-count]").forEach(function (el) {
      el.textContent = n;
      el.hidden = empty;
    });
    document.querySelectorAll(".cart-toggle").forEach(function (el) {
      el.setAttribute("aria-label", n === 1 ? T("Shopping bag, 1 item") : T("Shopping bag, {n} items", { n: n }));
    });
    document.querySelectorAll("[data-bag-items]").forEach(function (el) {
      el.innerHTML = items.map(itemHtml).join("");
    });
    document.querySelectorAll("[data-bag-subtotal]").forEach(function (el) {
      setPrice(el, subtotal());
    });
    document.querySelectorAll("[data-bag-empty]").forEach(function (el) { el.hidden = !empty; });
    document.querySelectorAll("[data-bag-filled]").forEach(function (el) { el.hidden = empty; });
    var fb = foundingOff();
    document.querySelectorAll("[data-founding-line]").forEach(function (el) { el.hidden = !fb.off; });
    document.querySelectorAll("[data-founding-watches]").forEach(function (el) { el.textContent = fb.watches > 1 ? T("({n} watches)", { n: fb.watches }) : ""; });
    document.querySelectorAll("[data-founding-amount]").forEach(function (el) { setPrice(el, fb.off, true); });
    document.querySelectorAll("[data-bag-total-line]").forEach(function (el) { el.hidden = !fb.off; });
    document.querySelectorAll("[data-bag-total]").forEach(function (el) { setPrice(el, subtotal() - fb.off); });
    window.dispatchEvent(new Event("vaurel:bag-change"));
  }

  /* ---------- Slide-out bag panel ---------- */
  var drawer, overlay, lastFocus;

  function buildDrawer() {
    overlay = document.createElement("div");
    overlay.className = "bag-overlay";
    overlay.setAttribute("data-bag-close", "");

    drawer = document.createElement("aside");
    drawer.className = "bag";
    drawer.id = "bag";
    drawer.setAttribute("role", "dialog");
    drawer.setAttribute("aria-modal", "true");
    drawer.setAttribute("aria-labelledby", "bag-title");
    drawer.innerHTML =
      '<div class="bag-header">' +
        '<h2 id="bag-title">' + T("Your Bag") + "</h2>" +
        '<button type="button" class="bag-close" data-bag-close aria-label="' + T("Close bag") + '">' +
          '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="1.2" fill="none"/></svg>' +
        "</button>" +
      "</div>" +
      '<div class="bag-body">' +
        '<div class="bag-empty" data-bag-empty>' +
          "<p>" + T("Your bag is empty.") + "</p>" +
          '<a href="collection.html" class="btn">' + T("Explore the Collection") + "</a>" +
        "</div>" +
        '<ul class="bag-items" data-bag-items></ul>' +
      "</div>" +
      '<div class="bag-footer" data-bag-filled>' +
        '<div class="bag-total"><span>' + T("Subtotal") + "</span><span data-bag-subtotal></span></div>" +
        '<div class="bag-total bag-total--credit" data-founding-line hidden><span>' + T("Founding price") + ' <span class="founding-watches" data-founding-watches></span></span><span data-founding-amount></span></div>' +
        '<div class="bag-total bag-total--muted"><span>' + T("Shipping") + "</span><span>" + T("Free worldwide") + "</span></div>" +
        '<div class="bag-total" data-bag-total-line hidden><span>' + T("Total") + "</span><span data-bag-total></span></div>" +
        '<p class="currency-note" data-currency-note hidden></p>' +
        '<p class="bag-note" data-shopify-html="' + escapeHtml(T("Pre-order: pay securely at checkout to reserve your watch. Every watch includes a 2-year warranty, and you can cancel any time before it ships for a full refund.")) + '">' + T("Pre-order: no payment is taken today. Every watch includes a 2-year warranty. We will confirm availability and payment with you by email.") + "</p>" +
        '<a href="checkout.html" class="btn btn--solid bag-checkout">' + T("Checkout") + "</a>" +
        '<button type="button" class="bag-continue" data-bag-close>' + T("Continue shopping") + "</button>" +
      "</div>";

    document.body.appendChild(overlay);
    document.body.appendChild(drawer);
    if (window.VAUREL_SHOPIFY_CHECKOUT) window.VAUREL_SHOPIFY_CHECKOUT.swapWording();
  }

  function openBag() {
    lastFocus = document.activeElement;
    document.body.classList.add("bag-open");
    drawer.classList.add("is-open");
    overlay.classList.add("is-open");
    drawer.querySelector(".bag-close").focus();
  }

  function closeBag() {
    document.body.classList.remove("bag-open");
    drawer.classList.remove("is-open");
    overlay.classList.remove("is-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function isOpen() {
    return drawer.classList.contains("is-open");
  }

  // Keep keyboard focus inside the open panel
  function trapFocus(event) {
    var focusable = drawer.querySelectorAll("a[href], button:not([disabled])");
    var visible = Array.prototype.filter.call(focusable, function (el) { return el.offsetParent !== null; });
    if (!visible.length) return;
    var first = visible[0];
    var last = visible[visible.length - 1];
    if (event.shiftKey && document.activeElement === first) { last.focus(); event.preventDefault(); }
    else if (!event.shiftKey && document.activeElement === last) { first.focus(); event.preventDefault(); }
  }

  /* ---------- Checkout page ---------- */
  function setUpCheckout() {
    var form = document.getElementById("checkout-form");
    if (!form) return;
    var done = document.getElementById("checkout-done");

    // Gift options appear when "This is a gift" is ticked
    var giftBox = document.getElementById("is-gift");
    var giftOptions = document.getElementById("gift-options");
    var giftNote = document.getElementById("gift-note");
    var giftCount = document.getElementById("gift-note-count");
    if (giftBox && giftOptions) {
      giftBox.addEventListener("change", function () { giftOptions.hidden = !giftBox.checked; });
    }
    if (giftNote && giftCount) {
      giftNote.addEventListener("input", function () { giftCount.textContent = giftNote.value.length; });
    }

    // Referral and store credit codes
    var referralInput = document.getElementById("referral-code");
    var creditInput = document.getElementById("credit-code");
    var tidyReferral = window.VAUREL_REFERRAL ? window.VAUREL_REFERRAL.tidy : function (c) { return c ? String(c).trim().toUpperCase() : null; };
    function referralCode() { return referralInput ? tidyReferral(referralInput.value) : null; }
    function updateCredits() {
      var ref = referralCode();
      var credit = creditInput && creditInput.value.trim();
      var fb = foundingOff();
      document.querySelectorAll("[data-referral-line]").forEach(function (el) { el.hidden = !ref; el.classList.toggle("is-not-applied", !!fb.off); });
      document.querySelectorAll("[data-referral-value]").forEach(function (el) { if (fb.off) el.textContent = T("Not combinable"); else setPrice(el, 75, true); });
      document.querySelectorAll("[data-referral-note]").forEach(function (el) { el.hidden = !(ref && fb.off); });
      document.querySelectorAll("[data-referral-code]").forEach(function (el) { el.textContent = ref || ""; });
      document.querySelectorAll("[data-credit-line]").forEach(function (el) { el.hidden = !credit; });
      document.querySelectorAll("[data-estimate-line]").forEach(function (el) { el.hidden = !ref && !fb.off; });
      document.querySelectorAll("[data-estimate]").forEach(function (el) {
        setPrice(el, Math.max(0, subtotal() - (fb.off || (ref ? 75 : 0))));
      });
    }
    if (referralInput) {
      var saved = window.VAUREL_REFERRAL && window.VAUREL_REFERRAL.get();
      if (saved && !referralInput.value) referralInput.value = saved;
      referralInput.addEventListener("input", updateCredits);
      referralInput.addEventListener("blur", function () { var c = referralCode(); if (c) referralInput.value = c; });
    }
    if (creditInput) creditInput.addEventListener("input", updateCredits);
    updateCredits();
    window.addEventListener("vaurel:bag-change", updateCredits);

    // With Shopify switched on (js/shopify.js), Shopify's checkout collects the address and payment
    var shop = window.VAUREL_SHOPIFY_CHECKOUT;
    var shopOn = !!(shop && shop.on());
    if (shopOn) {
      form.querySelectorAll(".email-only [required]").forEach(function (el) { el.required = false; });
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!items.length) return;

      if (shopOn) {
        var d = new FormData(form);
        var code = referralCode();
        var fbs = foundingOff();
        var foundingCode = (window.VAUREL_SHOPIFY || {}).foundingCode;
        var isGift = !!d.get("gift");
        var button = form.querySelector(".checkout-submit");
        var error = document.getElementById("checkout-error");
        button.disabled = true;
        button.textContent = T("Opening secure checkout\u2026");
        if (error) error.hidden = true;
        shop.start({
          items: items.map(function (i) { return { id: i.id, qty: i.qty }; }),
          discountCodes: fbs.off ? [foundingCode] : code ? [code] : [],
          attributes: {
            "Gift order": isGift ? "Yes" : "",
            "Gift wrapping": isGift ? (d.get("gift_wrap") ? "Yes (complimentary)" : "No") : "",
            "Leave the price out": isGift ? (d.get("hide_price") ? "Yes" : "No") : "",
            "Gift note": isGift ? (d.get("gift_note") || "").trim() : "",
            "Founding Edition watches": fbs.watches ? String(fbs.watches) : "",
            "Referral code": code ? code + (fbs.off ? " (not applied: Founding Edition)" : "") : "",
            "Prices seen in": window.VAUREL_PRICE ? window.VAUREL_PRICE.currency() : "",
            "Site language": pageLanguage(),
          },
          note: (d.get("notes") || "").trim(),
        }).then(function (url) {
          window.location.href = url;
        }).catch(function () {
          button.disabled = false;
          button.textContent = T("Continue to Secure Checkout");
          if (error) {
            error.textContent = T("We couldn\u2019t open the secure checkout. Please try again in a moment, or email us at {email}.", { email: ORDER_EMAIL });
            error.hidden = false;
          }
        });
        return;
      }

      var data = new FormData(form);
      var lines = items.map(function (item) {
        return "- " + item.name + (item.variant ? " (" + item.variant + ")" : "") + " x " + item.qty + "  (" + money.format(item.price * item.qty) + ")";
      });
      var body = [
        "New pre-order",
        "",
        lines.join("\n"),
        "",
        "Subtotal: " + money.format(subtotal()),
        "",
        "Name: " + data.get("name"),
        "Email: " + data.get("email"),
        "Phone: " + data.get("phone"),
        "Shipping address: " + data.get("address") + ", " + data.get("city") + ", " + data.get("country"),
        "Notes: " + (data.get("notes") || "-")
      ];
      if (pageLanguage()) body.push("Site language: " + pageLanguage() + " (the customer used the " + pageLanguage() + " website)");
      var ref = referralCode();
      var credit = (data.get("credit") || "").trim().toUpperCase();
      var fb = foundingOff();
      var extra = [];
      if (fb.off) extra.push("FOUNDING EDITION: " + fb.watches + (fb.watches === 1 ? " watch" : " watches") + " at the founding price (\u2212" + money.format(fb.off) + "). Assign founding number(s) and update js/founding.js.");
      if (ref) extra.push("Referral code: " + ref + (fb.off ? " (not applied: not combinable with the founding price)" : " ($75 off the first watch, if confirmed)"));
      if (credit) extra.push("Store credit code(s): " + credit);
      if (fb.off || ref) extra.push("Estimated total: " + money.format(Math.max(0, subtotal() - (fb.off || (ref ? 75 : 0)))));
      var shownIn = window.VAUREL_PRICE && window.VAUREL_PRICE.currency();
      if (shownIn && shownIn !== "USD") {
        extra.push("Customer saw prices in " + shownIn + " (about " + window.VAUREL_PRICE.local(Math.max(0, subtotal() - (fb.off || (ref ? 75 : 0)))) + "). Charge in US dollars.");
      }
      if (extra.length) {
        var afterSubtotal = body.findIndex(function (line) { return line.indexOf("Subtotal:") === 0; }) + 1;
        body.splice.apply(body, [afterSubtotal, 0].concat(extra, [""]));
      }
      if (data.get("gift")) {
        body.splice(2, 0,
          "*** GIFT ORDER ***",
          "Gift wrapping: " + (data.get("gift_wrap") ? "Yes (complimentary)" : "No"),
          "Leave the price out of the parcel: " + (data.get("hide_price") ? "Yes" : "No"),
          "Handwritten gift note: " + ((data.get("gift_note") || "").trim() || "(none)"),
          "");
      }
      body = body.join("\n");

      var subject = (data.get("gift") ? "GIFT pre-order from " : "Pre-order from ") + data.get("name");
      var href = "mailto:" + ORDER_EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      done.querySelector("[data-resend]").href = href;
      window.location.href = href;

      form.hidden = true;
      done.hidden = false;
      done.focus();
    });

    done.querySelector("[data-clear]").addEventListener("click", function () {
      var firstName = (form.querySelector("#name").value || "").trim().split(/\s+/)[0];
      // A referral is for the first order only
      if (referralCode() && window.VAUREL_REFERRAL) window.VAUREL_REFERRAL.clear();
      // Thank you, with the Refer a Friend offer (checkout.html)
      var thanks = document.getElementById("checkout-thanks");
      if (!thanks) { clear(); window.location.href = "index.html"; return; }
      document.body.classList.add("checkout-complete");
      thanks.querySelector("[data-thanks-name]").textContent = firstName ? T("Thank you, {name}. ", { name: firstName }) : "";
      clear();
      thanks.hidden = false;
      document.querySelectorAll(".page-hero").forEach(function (h) { h.hidden = true; });
      window.scrollTo(0, 0);
      thanks.focus();
    });
  }

  // For other scripts, e.g. the Gift Guide's "Pre-order the Pair"
  window.VAUREL_CART = {
    add: function (product) { add(product); },
    open: function () { openBag(); },
  };

  /* ---------- Wire everything up ---------- */
  function init() {
    save(); // store the catalogue-synced bag
    buildDrawer();
    render();
    setUpCheckout();

    document.addEventListener("click", function (event) {
      var addBtn = event.target.closest("[data-add-to-cart]");
      if (addBtn) {
        event.preventDefault(); // the button's email link is only a fallback without JavaScript
        add({
          id: addBtn.dataset.id,
          name: addBtn.dataset.name,
          variant: addBtn.dataset.variant,
          price: Number(addBtn.dataset.price),
          image: addBtn.dataset.image
        });
        openBag();
        return;
      }

      if (event.target.closest(".cart-toggle")) {
        event.preventDefault();
        openBag();
        return;
      }

      if (event.target.closest("[data-bag-close]")) {
        closeBag();
        return;
      }

      var line = event.target.closest(".bag-item");
      if (!line) return;
      var id = line.dataset.id;
      var list = line.parentElement;
      var qtyBtn = event.target.closest("[data-qty]");
      if (qtyBtn) {
        var step = qtyBtn.dataset.qty;
        setQty(id, find(id).qty + Number(step));
        // The list was redrawn: put focus back on the same button
        var again = list.querySelector('[data-id="' + id + '"] [data-qty="' + step + '"]');
        if (again) again.focus();
        else if (isOpen()) drawer.querySelector(".bag-close").focus();
      } else if (event.target.closest("[data-remove]")) {
        remove(id);
        if (isOpen()) drawer.querySelector(".bag-close").focus();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (!isOpen()) return;
      if (event.key === "Escape") closeBag();
      else if (event.key === "Tab") trapFocus(event);
    });

    // Keep the bag in sync if it changes in another tab
    window.addEventListener("storage", function (event) {
      if (event.key === STORAGE_KEY) { items = syncWithCatalogue(load()); render(); }
    });
  }

  init();
})();
