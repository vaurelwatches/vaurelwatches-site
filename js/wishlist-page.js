/* ==========================================================================
   Vaurel — My Wishlist page (wishlist.html)
   Shows the saved watches, or a wishlist someone shared (?share=id1,id2),
   and makes a link to share your own.
   ========================================================================== */
(function () {
  "use strict";
  var wl = window.VAUREL_WISHLIST;
  var shop = window.VAUREL_SHOP;
  if (!wl || !shop) return;

  var shared = shop.sharedIds();
  var title = document.getElementById("wishlist-title");
  var intro = document.getElementById("wishlist-intro");
  var mine = document.getElementById("wishlist-mine");
  var theirs = document.getElementById("wishlist-shared");
  var empty = document.querySelector("[data-collection-empty]");

  if (shared) {
    var found = shop.wishlistWatches();
    title.textContent = T("A Wishlist for You");
    intro.textContent = found.length
      ? T("Someone shared the Vaurel watches they love. Planning a gift? Add complimentary gift wrapping and a handwritten note at checkout.")
      : T("This shared wishlist is empty or out of date. Explore the collection instead.");
    mine.hidden = true;
    theirs.hidden = !found.length;
    theirs.querySelector("[data-save-all]").addEventListener("click", function (e) {
      found.forEach(function (p) { wl.add(p.id); });
      e.currentTarget.textContent = T("Saved to My Wishlist");
      e.currentTarget.disabled = true;
    });
    return;
  }

  function link() {
    return new URL("wishlist.html?share=" + wl.ids().join(","), location.href).href;
  }

  function update() {
    shop.refresh();
    mine.hidden = wl.ids().length === 0;
    if (empty) empty.hidden = wl.ids().length > 0;
  }
  window.addEventListener("vaurel:wishlist-change", update);
  update();

  var copy = mine.querySelector("[data-copy-wishlist]");
  copy.addEventListener("click", function () {
    var done = function () { copy.textContent = T("Link Copied"); setTimeout(function () { copy.textContent = T("Copy Link"); }, 2000); };
    if (navigator.clipboard) navigator.clipboard.writeText(link()).then(done, function () {});
  });
  var share = mine.querySelector("[data-share-wishlist]");
  if (navigator.share) {
    share.hidden = false;
    share.addEventListener("click", function () {
      navigator.share({ title: T("My Vaurel wishlist"), text: T("The Vaurel watches I love:"), url: link() }).catch(function () {});
    });
  }
  mine.querySelector("[data-email-wishlist]").addEventListener("click", function (e) {
    e.currentTarget.href = "mailto:?subject=" + encodeURIComponent(T("My Vaurel wishlist")) +
      "&body=" + encodeURIComponent(T("The Vaurel watches I love:") + " " + link());
  });
})();
