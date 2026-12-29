/* ==========================================================================
   Vaurel — Instagram section on the Home page
   Hand-picked photos, each opening Instagram. To change them, edit the list:
     image: a photo in this website (square crops work best)
     alt:   a short description of the photo, for screen readers
     link:  the Instagram post's address (or the profile, until you have posts)
   Then raise the ?v= number on every page.
   ========================================================================== */
window.VAUREL_INSTAGRAM = {
  handle: "vaurelofficial",
  posts: [
    { image: "images/watches/womens-blush-ivory/wrist-sm.jpg", alt: T("Blush Ivory on the wrist"), link: "" },
    { image: "images/watches/mens-espresso-brown/wrist-sm.jpg", alt: T("Espresso Brown with a white shirt cuff"), link: "" },
    { image: "images/watches/mens-silver-ivory/dial-sm.jpg", alt: T("Silver Ivory dial and the open V"), link: "" },
    { image: "images/watches/womens-rose-pink/wrist-sm.jpg", alt: T("Rose Pink on the wrist"), link: "" },
    { image: "images/watches/mens-emerald-green/wrist-sm.jpg", alt: T("Emerald Green with a tailored suit"), link: "" },
    { image: "images/watches/mens-midnight-blue/dial-sm.jpg", alt: T("Midnight Blue dial close-up"), link: "" },
    { image: "images/watches/womens-espresso-brown/wrist-sm.jpg", alt: T("Women's Espresso Brown on the wrist"), link: "" },
    { image: "images/watches/mens-obsidian-black/side-sm.jpg", alt: T("Obsidian Black crown with the V"), link: "" },
  ],
};

(function () {
  "use strict";
  var ig = window.VAUREL_INSTAGRAM;
  var grid = document.querySelector("[data-instagram]");
  if (!grid || !ig || !ig.posts.length) return;
  var profile = "https://www.instagram.com/" + ig.handle + "/";
  var version = window.VAUREL_PHOTO_VERSION || 1;

  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }

  grid.innerHTML = ig.posts.map(function (post) {
    // Our own photos are shown as their lighter .webp copies (tools/webp.py)
    var src = window.VAUREL_ASSET(/^images\/.*\.jpg$/.test(post.image) ? post.image.replace(/\.jpg$/, ".webp") : post.image) + (post.image.indexOf("?") === -1 ? "?v=" + version : "");
    return (
      '<li><a href="' + esc(post.link || profile) + '" target="_blank" rel="noopener" class="ig-tile"' +
        ' aria-label="' + esc(T("{name}, on Instagram (opens in a new tab)", { name: post.alt })) + '">' +
        '<img src="' + esc(src) + '" alt="" width="560" height="560" loading="lazy" decoding="async">' +
        '<span class="ig-overlay" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28" focusable="false">' +
          '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="0.9" class="icon-fill"/>' +
        "</svg></span>" +
      "</a></li>"
    );
  }).join("");
  document.querySelectorAll("[data-instagram-profile]").forEach(function (a) { a.href = profile; });
  document.querySelectorAll("[data-instagram-handle]").forEach(function (el) { el.textContent = "@" + ig.handle; });
})();
