/* ==========================================================================
   Vaurel — welcome pop-up for launch news
   Shown once to first-time visitors: after about 15 seconds, after scrolling
   halfway down a page, or (on computers) when the mouse heads to leave.
   A centred window on computers, a small panel from the bottom on phones.
   Never shown to anyone who has signed up; after closing it, it stays away
   for 30 days. Not shown on checkout, registration or "page not found".
   ========================================================================== */
(function () {
  "use strict";
  var SEEN = "vaurel-welcome-seen";
  var DAYS = 30;
  var DELAY = 15000;

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return "blocked"; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  // Testing: add ?welcome=test to any page address to open it straight away, whatever happened before
  var testing = new URLSearchParams(location.search).get("welcome") === "test";

  var page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  if (!testing) {
    if (/^(checkout|register|refer|tryon)\.html$/.test(page) || document.querySelector(".notfound-hero")) return;
    if (get("vaurel-signed-up")) return;
    var seen = Number(get(SEEN) || 0);
    if (get(SEEN) === "blocked" || (seen && Date.now() - seen < DAYS * 864e5)) return;
    if (window.VAUREL_REFERRAL_ARRIVED || new URLSearchParams(location.search).has("ref")) return; // a referral welcome is already showing
  }

  // Built now (hidden), so js/signup.js wires up its form like the others
  var box = document.createElement("div");
  box.className = "welcome";
  box.hidden = true;
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-labelledby", "welcome-title");
  box.innerHTML =
    '<div class="welcome-backdrop" data-welcome-close></div>' +
    '<div class="welcome-panel">' +
      '<button type="button" class="welcome-close" data-welcome-close aria-label="' + T("Close") + '">' +
        '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>' +
      '<div class="welcome-media" aria-hidden="true"><img src="' + window.VAUREL_ASSET("images/watches/womens-blush-ivory/wrist-sm.webp") + '" alt="" width="560" height="700" loading="lazy"></div>' +
      '<div class="welcome-text">' +
        '<span class="eyebrow">' + T("Launch News") + "</span>" +
        '<h2 id="welcome-title">' + T("Be the First to Know") + "</h2>" +
        "<p>" + T("New watches, Founding Edition updates and launch dates, straight to your inbox. Nothing else.") + "</p>" +
        '<form class="signup-form welcome-form" data-signup novalidate>' +
          '<label class="visually-hidden" for="signup-welcome">' + T("Email address") + "</label>" +
          '<input type="email" id="signup-welcome" name="email" autocomplete="email" placeholder="' + T("Your email address") + '" required>' +
          '<button type="submit" class="btn btn--solid">' + T("Notify Me") + "</button>" +
          '<p class="signup-message" role="status" aria-live="polite"></p>' +
        "</form>" +
        '<p class="welcome-note">' + T("Unsubscribe at any time. See our <a href=\"privacy.html\">Privacy Policy</a>.") + "</p>" +
        '<button type="button" class="welcome-later" data-welcome-close>' + T("No thanks") + "</button>" +
      "</div>" +
    "</div>";
  document.body.appendChild(box);

  var lastFocus = null, shown = false, timer;

  function busy() {
    return document.body.classList.contains("bag-open") || document.body.classList.contains("lightbox-open") ||
      document.querySelector(".nav-toggle:checked");
  }

  function open() {
    if (shown) return;
    if (busy()) { clearTimeout(timer); timer = setTimeout(open, 4000); return; }
    shown = true;
    set(SEEN, String(Date.now()));
    lastFocus = document.activeElement;
    box.hidden = false;
    document.body.classList.add("welcome-open");
    requestAnimationFrame(function () { requestAnimationFrame(function () { box.classList.add("is-open"); }); });
    setTimeout(function () { var i = box.querySelector("input"); if (i) i.focus({ preventScroll: true }); }, 350);
    stopWatching();
  }

  function close() {
    box.classList.remove("is-open");
    document.body.classList.remove("welcome-open");
    setTimeout(function () { box.hidden = true; }, 300);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  box.addEventListener("click", function (e) { if (e.target.closest("[data-welcome-close]")) close(); });
  document.addEventListener("keydown", function (e) {
    if (box.hidden) return;
    if (e.key === "Escape") { close(); return; }
    if (e.key === "Tab") {
      var f = Array.prototype.filter.call(box.querySelectorAll("button, input, a[href]"), function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { f[f.length - 1].focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { f[0].focus(); e.preventDefault(); }
    }
  });
  window.addEventListener("vaurel:signed-up", function () {
    if (!box.hidden) setTimeout(close, 3500);
  });

  // When to open: time on page, half the page scrolled, or leaving (computers)
  var arrived = Date.now();
  function onScroll() {
    var h = document.documentElement.scrollHeight - innerHeight;
    if (h > 0 && scrollY / h > 0.5) open();
  }
  function onLeave(e) {
    if (!e.relatedTarget && e.clientY <= 0 && Date.now() - arrived > 5000) open();
  }
  function stopWatching() {
    clearTimeout(timer);
    window.removeEventListener("scroll", onScroll);
    document.removeEventListener("mouseout", onLeave);
  }
  timer = setTimeout(open, testing ? 600 : (window.VAUREL_WELCOME_DELAY || DELAY));
  window.addEventListener("scroll", onScroll, { passive: true });
  if (window.matchMedia && window.matchMedia("(hover: hover)").matches) document.addEventListener("mouseout", onLeave);
})();
