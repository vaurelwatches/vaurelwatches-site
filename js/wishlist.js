/* ==========================================================================
   Vaurel — wishlist
   Hearts on watch cards and watch pages save watches to this browser (no
   account needed), counted by the heart in the header. wishlist.html lists
   them, and makes a link to share them (wishlist.html?share=id1,id2).
   ========================================================================== */
window.VAUREL_WISHLIST = (function () {
  "use strict";

  var KEY = "vaurel-wishlist";
  var known = (window.VAUREL_PRODUCTS || []).map(function (p) { return p.id; });

  function read() {
    try {
      var list = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(list) ? list.filter(function (id) { return known.indexOf(id) !== -1; }) : [];
    } catch (e) { return []; }
  }
  var ids = read();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch (e) {}
    paint();
    window.dispatchEvent(new Event("vaurel:wishlist-change"));
  }

  function has(id) { return ids.indexOf(id) !== -1; }
  function add(id) { if (!has(id) && known.indexOf(id) !== -1) { ids.unshift(id); save(); } }
  function remove(id) { ids = ids.filter(function (x) { return x !== id; }); save(); }
  function toggle(id) { if (has(id)) remove(id); else add(id); return has(id); }

  function nameOf(id) {
    var p = (window.VAUREL_PRODUCTS || []).filter(function (x) { return x.id === id; })[0];
    return p ? (p.collection === "women" ? T("Women\u2019s") : T("Men\u2019s")) + " " + p.name : T("watch");
  }

  var HEART = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M12 20.3s-7.8-4.7-7.8-10.4A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.8 2.6c0 5.7-7.8 10.4-7.8 10.4z"/></svg>';

  // Heart button for a watch: shop.js places these on cards and watch pages
  // With a visible label, screen readers read that label (so it matches what people see and say), plus the watch name
  function button(id, extraClass, withLabel) {
    return '<button type="button" class="wish-btn ' + (extraClass || "") + '" data-wish="' + id + '" aria-pressed="' + has(id) + '"' +
      (withLabel ? ">" : ' aria-label="' + T("Save the {name} to your wishlist", { name: nameOf(id) }) + '">') + HEART +
      (withLabel ? '<span class="wish-label">' + (has(id) ? T("Saved to Wishlist") : T("Add to Wishlist")) + '</span><span class="visually-hidden">, ' + nameOf(id) + "</span>" : "") + "</button>";
  }

  function paint() {
    document.querySelectorAll("[data-wish]").forEach(function (btn) {
      var on = has(btn.getAttribute("data-wish"));
      btn.setAttribute("aria-pressed", on);
      var label = btn.querySelector(".wish-label");
      if (!label) btn.setAttribute("aria-label", on ? T("Remove the {name} from your wishlist", { name: nameOf(btn.getAttribute("data-wish")) }) : T("Save the {name} to your wishlist", { name: nameOf(btn.getAttribute("data-wish")) }));
      if (label) label.textContent = on ? T("Saved to Wishlist") : T("Add to Wishlist");
    });
    document.querySelectorAll("[data-wish-count]").forEach(function (el) {
      el.textContent = ids.length;
      el.hidden = ids.length === 0;
    });
    document.querySelectorAll(".wish-toggle").forEach(function (el) {
      el.setAttribute("aria-label", ids.length === 1 ? T("Wishlist, 1 watch") : T("Wishlist, {n} watches", { n: ids.length }));
    });
  }

  var toastTimer;
  function toast(text) {
    var t = document.querySelector(".wish-toast");
    if (!t) {
      t = document.createElement("div");
      t.className = "wish-toast";
      t.setAttribute("role", "status");
      document.body.appendChild(t);
    }
    t.innerHTML = "";
    var p = document.createElement("span");
    p.textContent = text;
    t.appendChild(p);
    var a = document.createElement("a");
    a.href = "wishlist.html";
    a.textContent = T("View wishlist");
    t.appendChild(a);
    t.classList.add("is-shown");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("is-shown"); }, 3200);
  }

  // Heart icon in the header, next to the bag
  function buildHeaderHeart() {
    document.querySelectorAll(".header-actions").forEach(function (actions) {
      if (actions.querySelector(".wish-toggle")) return;
      var a = document.createElement("a");
      a.href = "wishlist.html";
      a.className = "wish-toggle";
      a.innerHTML = HEART + '<span class="cart-count wish-count" data-wish-count hidden>0</span>';
      if (/wishlist\.html$/.test(location.pathname)) a.setAttribute("aria-current", "page");
      actions.insertBefore(a, actions.querySelector(".cart-toggle"));
    });
    paint();
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("[data-wish]");
    if (!btn) return;
    e.preventDefault();
    var id = btn.getAttribute("data-wish");
    var on = toggle(id);
    btn.classList.remove("is-popping");
    void btn.offsetWidth;
    if (on) btn.classList.add("is-popping");
    if (on && !/wishlist\.html$/.test(location.pathname)) toast(T("The {name} is saved to your wishlist.", { name: nameOf(id) }));
  });

  // Another tab changed the wishlist
  window.addEventListener("storage", function (e) {
    if (e.key === KEY) { ids = read(); paint(); window.dispatchEvent(new Event("vaurel:wishlist-change")); }
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", buildHeaderHeart);
  else buildHeaderHeart();

  return { ids: function () { return ids.slice(); }, has: has, add: add, remove: remove, toggle: toggle, button: button, paint: paint };
})();
