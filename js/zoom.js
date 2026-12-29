/* ==========================================================================
   Vaurel — photo zoom and full-screen gallery (watch pages)
   Computers: move the mouse over a photo to magnify it; click to open the
   full-screen gallery. In the gallery: click or scroll to zoom, arrow keys
   to move between photos, Esc to close.
   Phones: tap a photo to open the gallery; pinch or double-tap to zoom,
   drag to look around, swipe to change photo, swipe down to close.
   The zoom goes as deep as the photo allows, so larger photos zoom further.
   ========================================================================== */
(function () {
  "use strict";
  var root = document.getElementById("product-page");
  if (!root) return;
  var gallery = root.querySelector(".gallery");
  if (!gallery) return;

  var slides = Array.prototype.slice.call(gallery.querySelectorAll(".gallery-slide img"));
  if (!slides.length) return;
  var track = gallery.querySelector(".gallery-track");
  var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function maxScaleFor(img, shownWidth) {
    var natural = img.naturalWidth || 1122;
    return Math.max(2, Math.min(4, (natural / Math.max(1, shownWidth)) * 1.6));
  }

  /* ---------- Hover zoom on the page (computers) ---------- */
  if (finePointer) {
    slides.forEach(function (img) {
      var slide = img.parentElement;
      slide.classList.add("can-zoom");
      slide.addEventListener("mouseenter", function () {
        img.style.setProperty("--zoom", Math.min(2.2, maxScaleFor(img, img.clientWidth)));
        slide.classList.add("is-zooming");
      });
      slide.addEventListener("mousemove", function (e) {
        var r = img.getBoundingClientRect();
        img.style.transformOrigin = ((e.clientX - r.left) / r.width) * 100 + "% " + ((e.clientY - r.top) / r.height) * 100 + "%";
      });
      slide.addEventListener("mouseleave", function () { slide.classList.remove("is-zooming"); });
    });
  }

  /* ---------- Full-screen gallery ---------- */
  var box, stage, big, counter, prevBtn, nextBtn, closeBtn, thumbs, lastFocus;
  var index = 0, scale = 1, tx = 0, ty = 0, maxScale = 3;

  function current() { return track ? Math.round(track.scrollLeft / Math.max(1, track.clientWidth)) : 0; }

  var ICON = {
    close: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>',
    prev: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg>',
    next: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M9 4l8 8-8 8"/></svg>',
  };

  function build() {
    box = document.createElement("div");
    box.className = "lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", (document.querySelector(".product-summary h1") || {}).textContent + " photos");
    box.hidden = true;
    box.innerHTML =
      '<button type="button" class="lb-btn lb-close" aria-label="' + T("Close") + '">' + ICON.close + "</button>" +
      '<div class="lb-stage"><img class="lb-img" alt="" draggable="false"></div>' +
      '<button type="button" class="lb-btn lb-prev" aria-label="' + T("Previous photo") + '">' + ICON.prev + "</button>" +
      '<button type="button" class="lb-btn lb-next" aria-label="' + T("Next photo") + '">' + ICON.next + "</button>" +
      '<div class="lb-bar"><p class="lb-count" aria-live="polite"></p>' +
      '<p class="lb-hint">' + (finePointer ? T("Click or scroll to zoom") : T("Pinch or double-tap to zoom")) + "</p></div>" +
      '<div class="lb-thumbs" role="group" aria-label="' + T("Choose a photo") + '">' +
        slides.map(function (img, i) {
          return '<button type="button" data-lb="' + i + '" aria-label="' + T("Photo {n}", { n: i + 1 }) + '"><img src="' + img.getAttribute("src").replace(/(\.(?:jpg|webp))/, "-sm$1").replace(/-sm-sm/, "-sm") + '" alt=""></button>';
        }).join("") +
      "</div>";
    document.body.appendChild(box);
    stage = box.querySelector(".lb-stage");
    big = box.querySelector(".lb-img");
    counter = box.querySelector(".lb-count");
    prevBtn = box.querySelector(".lb-prev");
    nextBtn = box.querySelector(".lb-next");
    closeBtn = box.querySelector(".lb-close");
    thumbs = box.querySelectorAll("[data-lb]");
    if (slides.length < 2) { prevBtn.hidden = true; nextBtn.hidden = true; box.querySelector(".lb-thumbs").hidden = true; }

    closeBtn.addEventListener("click", close);
    prevBtn.addEventListener("click", function () { show(index - 1); });
    nextBtn.addEventListener("click", function () { show(index + 1); });
    thumbs.forEach(function (t) { t.addEventListener("click", function () { show(Number(t.getAttribute("data-lb"))); }); });
    document.addEventListener("keydown", function (e) { if (!box.hidden) onKey(e); });
    big.addEventListener("load", function () { maxScale = maxScaleFor(big, big.clientWidth); });
    setUpGestures();
  }

  function apply(animate) {
    // Keep the photo inside the screen while zoomed
    var w = big.clientWidth, h = big.clientHeight;
    var limitX = Math.max(0, (w * scale - stage.clientWidth) / 2);
    var limitY = Math.max(0, (h * scale - stage.clientHeight) / 2);
    tx = Math.max(-limitX, Math.min(limitX, tx));
    ty = Math.max(-limitY, Math.min(limitY, ty));
    big.style.transition = animate && !reduceMotion ? "transform 0.25s ease" : "none";
    big.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + scale + ")";
    box.classList.toggle("is-zoomed", scale > 1.01);
  }

  function zoomTo(newScale, cx, cy, animate) {
    newScale = Math.max(1, Math.min(maxScale, newScale));
    // Zoom towards the point (cx, cy) on screen
    var r = stage.getBoundingClientRect();
    var px = cx - (r.left + r.width / 2), py = cy - (r.top + r.height / 2);
    tx = px - ((px - tx) * newScale) / scale;
    ty = py - ((py - ty) * newScale) / scale;
    scale = newScale;
    if (scale === 1) { tx = 0; ty = 0; }
    apply(animate);
  }

  function reset() { scale = 1; tx = 0; ty = 0; if (big) apply(false); }

  function show(i) {
    index = (i + slides.length) % slides.length;
    reset();
    big.src = slides[index].getAttribute("src");
    big.alt = slides[index].alt;
    counter.textContent = (index + 1) + " / " + slides.length;
    thumbs.forEach(function (t, k) {
      t.classList.toggle("is-active", k === index);
      if (k === index) t.setAttribute("aria-current", "true"); else t.removeAttribute("aria-current");
    });
  }

  function open(i) {
    if (!box) build();
    lastFocus = document.activeElement;
    box.hidden = false;
    document.body.classList.add("lightbox-open");
    show(i);
    requestAnimationFrame(function () { box.classList.add("is-open"); });
    closeBtn.focus();
  }

  function close() {
    box.classList.remove("is-open");
    box.hidden = true;
    document.body.classList.remove("lightbox-open");
    // Leave the page gallery on the photo they were looking at
    if (track) {
      var target = index;
      requestAnimationFrame(function () { track.scrollTo({ left: target * track.clientWidth, behavior: "auto" }); });
    }
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function onKey(e) {
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); show(index - 1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); show(index + 1); }
    else if (e.key === "+" || e.key === "=") { var r = stage.getBoundingClientRect(); zoomTo(scale * 1.5, r.left + r.width / 2, r.top + r.height / 2, true); }
    else if (e.key === "-") { var r2 = stage.getBoundingClientRect(); zoomTo(scale / 1.5, r2.left + r2.width / 2, r2.top + r2.height / 2, true); }
    else if (e.key === "Tab") {
      // Keep keyboard focus inside the gallery
      var f = Array.prototype.filter.call(box.querySelectorAll("button"), function (b) { return !b.hidden && b.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { f[f.length - 1].focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { f[0].focus(); e.preventDefault(); }
    }
  }

  /* ---------- Gestures: click, scroll, drag, pinch, double-tap, swipe ---------- */
  function setUpGestures() {
    var pointers = {};
    var start = null;      // first touch of a gesture
    var pinch = null;      // two-finger zoom
    var lastTap = 0, moved = false;

    stage.addEventListener("wheel", function (e) {
      e.preventDefault();
      zoomTo(scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY, false);
    }, { passive: false });

    stage.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pointers);
      if (ids.length === 1) { start = { x: e.clientX, y: e.clientY, tx: tx, ty: ty, t: Date.now() }; moved = false; }
      if (ids.length === 2) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), scale: scale };
      }
    });

    stage.addEventListener("pointermove", function (e) {
      if (!pointers[e.pointerId]) return;
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pointers);
      if (ids.length === 2 && pinch) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        zoomTo(pinch.scale * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.d), (a.x + b.x) / 2, (a.y + b.y) / 2, false);
        moved = true;
        return;
      }
      if (!start) return;
      var dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;
      if (scale > 1.01) {
        tx = start.tx + dx; ty = start.ty + dy; apply(false);
      } else if (e.pointerType !== "mouse") {
        // Not zoomed: the photo follows the finger for a swipe
        big.style.transition = "none";
        big.style.transform = Math.abs(dy) > Math.abs(dx) && dy > 0
          ? "translateY(" + dy + "px)"
          : "translateX(" + dx + "px)";
        box.style.setProperty("--lb-fade", Math.abs(dy) > Math.abs(dx) && dy > 0 ? Math.max(0.4, 1 - dy / 600) : 1);
      }
    });

    function end(e) {
      if (!pointers[e.pointerId]) return;
      delete pointers[e.pointerId];
      if (Object.keys(pointers).length) { pinch = null; return; }
      pinch = null;
      var s = start; start = null;
      box.style.setProperty("--lb-fade", 1);
      if (!s) return;
      var dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (scale <= 1.01 && e.pointerType !== "mouse" && moved) {
        if (dy > 90 && Math.abs(dy) > Math.abs(dx)) return close();
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) return show(index + (dx < 0 ? 1 : -1));
        apply(true);
        return;
      }
      if (moved) return;
      // A tap or click without moving
      if (e.pointerType === "mouse") {
        zoomTo(scale > 1.01 ? 1 : Math.min(2.5, maxScale), e.clientX, e.clientY, true);
      } else {
        var now = Date.now();
        if (now - lastTap < 320) { zoomTo(scale > 1.01 ? 1 : Math.min(2.5, maxScale), e.clientX, e.clientY, true); lastTap = 0; }
        else lastTap = now;
      }
    }
    stage.addEventListener("pointerup", end);
    stage.addEventListener("pointercancel", end);
    window.addEventListener("resize", function () { if (box && !box.hidden) apply(false); });
  }

  /* ---------- Open from the page ---------- */
  slides.forEach(function (img, i) {
    var slide = img.parentElement;
    slide.setAttribute("role", "button");
    slide.setAttribute("tabindex", "0");
    slide.setAttribute("aria-label", T("View {name} full screen", { name: img.alt }));
    slide.addEventListener("click", function () { open(i); });
    slide.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(i); }
    });
  });

  var expand = document.createElement("button");
  expand.type = "button";
  expand.className = "gallery-expand";
  expand.setAttribute("aria-label", T("View photos full screen"));
  expand.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M8 10.5h5M10.5 8v5"/></svg>';
  expand.addEventListener("click", function () { open(current()); });
  (track ? track.parentElement : gallery).appendChild(expand);
})();
