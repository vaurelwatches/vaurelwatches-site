/* ==========================================================================
   Vaurel — recently viewed watches
   Watch pages remember the last watches opened (in this browser only).
   They show as a "Recently Viewed" row on watch pages, and as small
   thumbnails in the slide-out bag.
   ========================================================================== */
(function () {
  "use strict";
  var KEY = "vaurel-recent";
  var MAX = 8;
  var shop = window.VAUREL_SHOP;
  if (!shop) return;

  function read() {
    try {
      var list = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(list) ? list.filter(function (id) { return shop.find(id); }) : [];
    } catch (e) { return []; }
  }
  function write(list) { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX))); } catch (e) {} }

  // On a watch page: remember it, and show the others
  var currentId = document.getElementById("product-page") ? new URLSearchParams(location.search).get("id") : null;
  var before = read();
  if (currentId && shop.find(currentId)) {
    write([currentId].concat(before.filter(function (id) { return id !== currentId; })));
  }
  var others = read().filter(function (id) { return id !== currentId; });

  var section = document.getElementById("recently-viewed");
  if (section) {
    var grid = section.querySelector("[data-recent-grid]");
    var list = others.slice(0, 4).map(shop.find);
    if (list.length) {
      grid.innerHTML = list.map(function (p) { return shop.cardHtml(p, "h3"); }).join("");
      section.hidden = false;
      if (window.VAUREL_WISHLIST) window.VAUREL_WISHLIST.paint();
    }
  }

  // In the slide-out bag
  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function fillBag() {
    var body = document.querySelector(".bag .bag-body");
    if (!body) return false;
    var strip = body.querySelector(".bag-recent");
    if (!strip) {
      strip = document.createElement("div");
      strip.className = "bag-recent";
      body.appendChild(strip);
    }
    var inBag = Array.prototype.map.call(document.querySelectorAll(".bag .bag-item"), function (li) { return li.getAttribute("data-id"); });
    var ids = read().filter(function (id) { return inBag.indexOf(id) === -1; }).slice(0, 4);
    strip.hidden = !ids.length;
    strip.innerHTML = ids.length
      ? '<p class="bag-recent-title">' + T("Recently viewed") + "</p><ul>" + ids.map(function (id) {
          var p = shop.find(id);
          return (
            '<li><a href="' + shop.url(p) + '">' +
              '<img src="' + shop.photo(p, p.angles[0], true) + '" alt="" width="56" height="70" loading="lazy">' +
              '<span class="bag-recent-name">' + esc(p.name) + "</span>" +
              '<span class="bag-recent-price">' + shop.price(shop.foundingPrice(p)) + "</span>" +
            "</a></li>"
          );
        }).join("") + "</ul>"
      : "";
    return true;
  }
  function start() { if (!fillBag()) setTimeout(start, 50); }
  start();
  window.addEventListener("vaurel:bag-change", fillBag);
})();
