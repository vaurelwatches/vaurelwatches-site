/* ==========================================================================
   Vaurel — Compare Watches (compare.html)
   Up to three watches side by side, from js/products.js. Links can choose the
   watches: compare.html?ids=mens-espresso-brown,womens-espresso-brown
   ========================================================================== */
(function () {
  "use strict";
  var root = document.querySelector("[data-compare]");
  var shop = window.VAUREL_SHOP;
  var products = window.VAUREL_PRODUCTS || [];
  if (!root || !shop || !products.length) return;

  var SLOTS = 3;
  var pickers = root.querySelector("[data-pickers]");
  var table = root.querySelector("[data-table]");
  var diffBox = root.querySelector("[data-diff]");

  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }

  // Which watches: from the link, or the first watch of each collection
  var wanted = (new URLSearchParams(location.search).get("ids") || "").split(",").map(function (s) { return s.trim(); })
    .filter(function (id) { return shop.find(id); });
  if (!wanted.length) wanted = [products.filter(function (p) { return p.collection === "men"; })[0], products.filter(function (p) { return p.collection === "women"; })[0]]
    .filter(Boolean).map(function (p) { return p.id; });
  if (wanted.length === 1) {
    var first = shop.find(wanted[0]);
    var twin = products.filter(function (p) { return p.collection !== first.collection && p.name === first.name; })[0] ||
      products.filter(function (p) { return p.collection === first.collection && p.id !== first.id; })[0];
    if (twin) wanted.push(twin.id);
  }
  var chosen = wanted.slice(0, SLOTS);
  while (chosen.length < SLOTS) chosen.push("");

  function options(selected) {
    var groups = [["men", T("Men’s")], ["women", T("Women’s")]];
    return '<option value="">' + T("Choose a watch") + "</option>" + groups.map(function (g) {
      return '<optgroup label="' + esc(g[1]) + '">' + products.filter(function (p) { return p.collection === g[0]; }).map(function (p) {
        return '<option value="' + p.id + '"' + (p.id === selected ? " selected" : "") + ">" + esc(p.name) + "</option>";
      }).join("") + "</optgroup>";
    }).join("");
  }

  function renderPickers() {
    pickers.innerHTML = chosen.map(function (id, i) {
      return '<label class="compare-picker"><span class="visually-hidden">' + T("Watch {n}", { n: i + 1 }) + "</span>" +
        '<select data-slot="' + i + '">' + options(id) + "</select></label>";
    }).join("");
  }

  function renderTable() {
    var list = chosen.map(shop.find).filter(Boolean);
    if (history.replaceState) history.replaceState(null, "", "compare.html" + (list.length ? "?ids=" + list.map(function (p) { return p.id; }).join(",") : ""));
    if (!list.length) { table.innerHTML = '<tbody><tr><td class="compare-empty">' + T("Choose a watch above to start comparing.") + "</td></tr></tbody>"; return; }
    var specs = list.map(shop.specs);
    var keys = [];
    specs.forEach(function (s) { Object.keys(s).forEach(function (k) { if (keys.indexOf(k) === -1) keys.push(k); }); });
    var rows = [[T("Collection"), list.map(function (p) { return esc(shop.label(p)); })],
      [T("Price"), list.map(function (p) { return shop.price(shop.foundingPrice(p)); })]];
    keys.forEach(function (k) { rows.push([esc(T(k)), specs.map(function (s) { return s[k] ? esc(T(s[k])) : "&ndash;"; })]); });
    var onlyDiff = diffBox.checked && list.length > 1;
    table.innerHTML =
      '<caption class="visually-hidden">' + T("Watch comparison") + "</caption>" +
      "<thead><tr><td></td>" + list.map(function (p) {
        return '<th scope="col"><a href="' + shop.url(p) + '" class="compare-watch">' +
          '<img src="' + shop.photo(p, p.angles[0], true) + '" alt="" width="560" height="700" loading="lazy">' +
          '<span class="compare-label">' + esc(shop.label(p)) + "</span><span class=\"compare-name\">" + esc(p.name) + "</span></a></th>";
      }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) {
        var same = r[1].every(function (v) { return v === r[1][0]; });
        if (onlyDiff && same) return "";
        return '<tr class="' + (!same ? "is-different" : "") + '"><th scope="row">' + r[0] + "</th>" + r[1].map(function (v) { return "<td>" + v + "</td>"; }).join("") + "</tr>";
      }).join("") +
      '<tr class="compare-buy"><th scope="row"><span class="visually-hidden">' + T("Pre-order") + "</span></th>" + list.map(function (p) {
        return '<td><button type="button" class="btn btn--solid" data-add-to-cart data-id="' + p.id + '" data-name="' + esc(p.name) + '" data-variant="' + esc(shop.label(p)) +
          '" data-price="' + p.price + '" data-image="' + esc(shop.photo(p, p.angles[0], true)) + '" aria-label="' + esc(T("Pre-order {name}", { name: shop.label(p) + " " + p.name })) + '">' + T("Pre-order") + "</button></td>";
      }).join("") + "</tr></tbody>";
  }

  renderPickers();
  renderTable();
  pickers.addEventListener("change", function (e) {
    var s = e.target.closest("[data-slot]");
    if (!s) return;
    chosen[Number(s.getAttribute("data-slot"))] = s.value;
    renderTable();
  });
  diffBox.addEventListener("change", renderTable);
  window.addEventListener("vaurel:currency-change", renderTable);
})();
