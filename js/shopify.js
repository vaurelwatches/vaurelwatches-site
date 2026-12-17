/* ==========================================================================
   Vaurel — Shopify checkout (switched off until the Shopify store exists)

   This website keeps its own pages, bag and checkout page. When Shopify is
   switched on, "Continue to Secure Checkout" sends the bag to Shopify's
   checkout, where the customer pays. Shopify handles payment, receipts,
   taxes and paying in their own currency, and you are paid in US dollars.

   TO SWITCH ON (see "Shopify checkout" in README.md):
     domain: your store's address, e.g. "vaurel.myshopify.com"
     token:  the Storefront API access token from Shopify's Headless channel
             (a public token, made to be used in websites: not your password)
   In Shopify, each watch's product "handle" must match its id in
   js/products.js (e.g. mens-emerald-green).
   While domain or token is empty, everything works by email as before.
   ========================================================================== */
window.VAUREL_SHOPIFY = {
  domain: "",
  token: "",
  apiVersion: "2026-10",
  foundingCode: "FOUNDING",   // Shopify discount code for the Founding Edition
};

window.VAUREL_SHOPIFY_CHECKOUT = (function () {
  "use strict";
  var cfg = window.VAUREL_SHOPIFY || {};

  function on() { return !!(cfg.domain && cfg.token); }

  function call(query, variables) {
    return fetch("https://" + cfg.domain.replace(/^https?:\/\//, "").replace(/\/+$/, "") + "/api/" + cfg.apiVersion + "/graphql.json", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": cfg.token },
      body: JSON.stringify({ query: query, variables: variables || {} }),
    })
      .then(function (r) { if (!r.ok) throw new Error("Shopify " + r.status); return r.json(); })
      .then(function (d) {
        if (d.errors && d.errors.length) throw new Error(d.errors[0].message);
        return d.data;
      });
  }

  // Each watch on this site is the Shopify product with the same handle
  function variantsFor(ids) {
    var unique = ids.filter(function (id, i) { return ids.indexOf(id) === i; });
    var query = "query {" + unique.map(function (id, i) {
      return " p" + i + ': product(handle: "' + String(id).replace(/[^a-z0-9-]/g, "") + '") { variants(first: 1) { nodes { id availableForSale } } }';
    }).join("") + " }";
    return call(query).then(function (data) {
      var map = {};
      unique.forEach(function (id, i) {
        var p = data["p" + i];
        var v = p && p.variants.nodes[0];
        if (!v) throw new Error("missing:" + id);
        map[id] = v;
      });
      return map;
    });
  }

  /* order = { items: [{id, qty}], discountCodes: [], attributes: {key: value}, note: "" }
     Resolves with Shopify's checkout address. */
  function start(order) {
    return variantsFor(order.items.map(function (i) { return i.id; })).then(function (variants) {
      var attributes = Object.keys(order.attributes || {}).filter(function (k) { return order.attributes[k]; }).map(function (k) {
        return { key: k, value: String(order.attributes[k]).slice(0, 500) };
      });
      return call(
        "mutation ($input: CartInput!) { cartCreate(input: $input) { cart { id checkoutUrl } userErrors { field message } } }",
        {
          input: {
            lines: order.items.map(function (i) { return { merchandiseId: variants[i.id].id, quantity: i.qty }; }),
            discountCodes: (order.discountCodes || []).filter(Boolean),
            attributes: attributes,
            note: (order.note || "").slice(0, 2000),
          },
        }
      );
    }).then(function (data) {
      var res = data.cartCreate;
      if (res.userErrors && res.userErrors.length) throw new Error(res.userErrors[0].message);
      return res.cart.checkoutUrl;
    });
  }

  // Wording that changes once payment is taken at checkout:
  // <p data-shopify-text="...">  or  <p data-shopify-html="...">
  function swapWording() {
    if (!on()) return;
    document.documentElement.classList.add("shopify-on");
    document.querySelectorAll("[data-shopify-text]").forEach(function (el) { el.textContent = el.getAttribute("data-shopify-text"); });
    document.querySelectorAll("[data-shopify-html]").forEach(function (el) { el.innerHTML = el.getAttribute("data-shopify-html"); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", swapWording);
  else swapWording();

  return { on: on, start: start, swapWording: swapWording };
})();
