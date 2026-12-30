/* ==========================================================================
   Vaurel — Try It On (tryon.html?id=<watch>)
   Shows a Vaurel on the visitor's own wrist, through their camera or in a
   photo of their wrist. Google's MediaPipe hand tracker (vendor/mediapipe,
   loaded only when needed) finds the wrist and hand; the watch cut-out
   (tools/cutouts.py) is placed across the wrist at true size, estimated from
   the width of the hand. Everything runs on the visitor's device.
   ========================================================================== */
(function () {
  "use strict";
  var root = document.querySelector("[data-tryon]");
  var shop = window.VAUREL_SHOP;
  var cutouts = window.VAUREL_TRYON_CUTOUTS || {};
  var sizes = window.VAUREL_SIZES || {};
  var products = (window.VAUREL_PRODUCTS || []).filter(function (p) { return cutouts[p.id]; });
  if (!root || !shop || !products.length) return;

  var HAND_MM = 78;                 // average width across the knuckles (index to little finger), adults
  var WRIST_OFFSET_MM = 30;         // the watch sits this far up the arm from the wrist crease
  var SMOOTH = 0.35;                // 0..1: how quickly the watch follows the wrist

  var video = root.querySelector("[data-video]");
  var canvas = root.querySelector("[data-canvas]");
  var ctx = canvas.getContext("2d");
  var startBox = root.querySelector("[data-start]");
  var statusEl = root.querySelector("[data-status]");
  var tools = root.querySelector("[data-tools]");
  var list = root.querySelector("[data-watches]");

  var params = new URLSearchParams(location.search);
  var current = shop.find(params.get("id")) || products[0];
  if (!cutouts[current.id]) current = products[0];
  var collection = current.collection;
  var images = {};
  var landmarker = null, loading = null, mode = null;   // mode: "camera" or "photo"
  var stream = null, facing = "user", still = null, pose = null, rafId = 0, lastVideoTime = -1;

  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function say(text) { statusEl.textContent = text || ""; statusEl.hidden = !text; }
  function asset(p) { return window.VAUREL_ASSET ? window.VAUREL_ASSET(p) : p; }

  function cutoutFor(p) {
    if (!images[p.id]) {
      var img = new Image();
      img.decoding = "async";
      img.src = asset("images/watches/" + p.id + "/tryon.webp?v=" + (window.VAUREL_PHOTO_VERSION || 1));
      img.onload = function () { if (mode === "photo") draw(); };
      images[p.id] = img;
    }
    return images[p.id];
  }

  /* ---------- Watch picker and details ---------- */
  function renderPicker() {
    root.querySelectorAll("[data-collection]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-collection") === collection ? "true" : "false");
    });
    list.innerHTML = products.filter(function (p) { return p.collection === collection; }).map(function (p) {
      var on = p.id === current.id;
      return '<li><button type="button" class="tryon-watch' + (on ? " is-current" : "") + '" data-watch="' + p.id + '" aria-pressed="' + on + '">' +
        '<img src="' + asset("images/watches/" + p.id + "/tryon.webp") + '" alt="" width="60" height="130" loading="lazy">' +
        "<span>" + esc(p.name) + "</span></button></li>";
    }).join("");
    root.querySelector("[data-watch-name]").textContent = shop.label(current) + " " + current.name;
    root.querySelector("[data-watch-price]").innerHTML = shop.price(shop.foundingPrice(current));
    root.querySelector("[data-buy]").innerHTML =
      '<button type="button" class="btn btn--solid" data-add-to-cart data-id="' + current.id + '" data-name="' + esc(current.name) +
        '" data-variant="' + esc(shop.label(current)) + '" data-price="' + current.price + '" data-image="' + esc(shop.photo(current, current.angles[0], true)) +
        '" aria-label="' + esc(T("Pre-order {name}", { name: shop.label(current) + " " + current.name })) + '">' + T("Pre-order") + "</button>" +
      '<a href="' + shop.url(current) + '" class="btn">' + T("View the Watch") + "</a>";
    cutoutFor(current);
    if (history.replaceState) history.replaceState(null, "", "tryon.html?id=" + encodeURIComponent(current.id));
    if (mode === "photo") draw();
  }
  root.addEventListener("click", function (e) {
    var w = e.target.closest("[data-watch]");
    if (w) { current = shop.find(w.getAttribute("data-watch")); renderPicker(); return; }
    var c = e.target.closest("[data-collection]");
    if (c && c.getAttribute("data-collection") !== collection) {
      collection = c.getAttribute("data-collection");
      // Same colour in the other collection if there is one (His & Hers), otherwise its first watch
      current = products.filter(function (p) { return p.collection === collection && p.name === current.name; })[0] ||
        products.filter(function (p) { return p.collection === collection; })[0];
      renderPicker();
    }
  });

  /* ---------- The hand tracker, loaded the first time it's needed ---------- */
  function loadTracker() {
    if (loading) return loading;
    say(T("Getting ready…"));
    var base = new URL(asset("vendor/mediapipe/"), location.href).href;
    loading = import(base + "vision_bundle.mjs").then(function (mp) {
      return mp.FilesetResolver.forVisionTasks(base + "wasm").then(function (files) {
        function make(delegate) {
          return mp.HandLandmarker.createFromOptions(files, {
            baseOptions: { modelAssetPath: base + "hand_landmarker.task", delegate: delegate },
            runningMode: "VIDEO", numHands: 1,
            minHandDetectionConfidence: 0.4, minHandPresenceConfidence: 0.4, minTrackingConfidence: 0.4,
          });
        }
        return make("GPU").catch(function () { return make("CPU"); });
      });
    }).then(function (lm) { landmarker = lm; say(""); return lm; })
      .catch(function (err) { loading = null; say(T("Sorry, Try It On couldn’t start on this device.")); throw err; });
    return loading;
  }

  /* ---------- Where the watch goes ---------- */
  // From the hand landmarks (in canvas pixels): centre, direction across the wrist, and pixels per mm
  function placeFrom(lms, handed) {
    var W = canvas.width, H = canvas.height;
    function pt(i) { return { x: lms[i].x * W, y: lms[i].y * H }; }
    var wrist = pt(0), middle = pt(9), index = pt(5), pinky = pt(17);
    var dx = wrist.x - middle.x, dy = wrist.y - middle.y;
    var len = Math.hypot(dx, dy) || 1;
    var up = { x: dx / len, y: dy / len };              // from the hand towards the elbow
    var pxPerMm = Math.hypot(index.x - pinky.x, index.y - pinky.y) / HAND_MM;
    if (!(pxPerMm > 0.2)) return null;
    var centre = { x: wrist.x + up.x * WRIST_OFFSET_MM * pxPerMm, y: wrist.y + up.y * WRIST_OFFSET_MM * pxPerMm };
    // The crown (3 o'clock) points towards the hand on a left wrist, towards the elbow on a right wrist
    var towardsHand = { x: -up.x, y: -up.y };
    var crown = handed === "Right" ? up : towardsHand;
    return { x: centre.x, y: centre.y, ax: crown.x, ay: crown.y, pxPerMm: pxPerMm };
  }

  // The tracker names the hand as if the image were a mirrored selfie. Camera frames and photos aren't
  // mirrored here (only the screen is), so the real hand is the other one.
  function realHand(res) {
    var c = res.handedness && res.handedness[0] && res.handedness[0][0];
    var named = c ? c.categoryName : "Right";
    return named === "Left" ? "Right" : "Left";
  }

  function smoothInto(next) {
    if (!next) return;
    if (!pose || mode === "photo") { pose = next; return; }
    var k = SMOOTH;
    pose = {
      x: pose.x + (next.x - pose.x) * k, y: pose.y + (next.y - pose.y) * k,
      ax: pose.ax + (next.ax - pose.ax) * k, ay: pose.ay + (next.ay - pose.ay) * k,
      pxPerMm: pose.pxPerMm + (next.pxPerMm - pose.pxPerMm) * k,
    };
  }

  /* ---------- Drawing ---------- */
  function draw(source) {
    source = source || (mode === "photo" ? still : video);
    if (!source) return;
    var mirror = mode === "camera" && facing === "user";
    ctx.save();
    if (mirror) { ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    ctx.restore();
    var img = cutoutFor(current);
    var info = cutouts[current.id];
    var mm = (sizes[current.collection] || {}).width;
    if (!pose || !img.complete || !img.naturalWidth || !info || !mm) return;
    var x = mirror ? canvas.width - pose.x : pose.x;
    var ax = mirror ? -pose.ax : pose.ax;
    var angle = Math.atan2(pose.ay, ax);
    var scale = (mm * pose.pxPerMm) / info.caseWidth;
    ctx.save();
    ctx.translate(x, pose.y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = 18 / scale;
    ctx.shadowOffsetY = 6 / scale;
    ctx.drawImage(img, -info.cx, -info.cy, info.width, info.height);
    ctx.restore();
  }

  function fit(w, h) {
    canvas.width = w; canvas.height = h;
    root.querySelector("[data-stage]").style.setProperty("--ratio", w + " / " + h);
  }

  /* ---------- Camera ---------- */
  function stopCamera() {
    cancelAnimationFrame(rafId);
    if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    stream = null;
  }

  function loop() {
    if (mode !== "camera") return;
    if (video.readyState >= 2 && landmarker && video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      var res = landmarker.detectForVideo(video, performance.now());
      if (res.landmarks && res.landmarks.length) {
        smoothInto(placeFrom(res.landmarks[0], realHand(res)));
        say("");
      } else {
        pose = null;
        say(T("Hold your wrist up to the camera, with your whole hand in view."));
      }
    }
    draw(video);
    rafId = requestAnimationFrame(loop);
  }

  function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      say(T("Your browser can’t open the camera here. Use a photo of your wrist instead."));
      return;
    }
    stopCamera();
    say(T("Opening your camera…"));
    navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
      .then(function (s) {
        stream = s;
        video.srcObject = s;
        return video.play();
      })
      .then(function () {
        mode = "camera"; pose = null;
        fit(video.videoWidth || 1280, video.videoHeight || 720);
        startBox.hidden = true; tools.hidden = false;
        root.querySelector("[data-flip]").hidden = false;
        return loadTracker();
      })
      .then(function () { say(T("Hold your wrist up to the camera, with your whole hand in view.")); loop(); })
      .catch(function (err) {
        if (err && (err.name === "NotAllowedError" || err.name === "SecurityError")) say(T("Camera access was not allowed. You can allow it in your browser settings, or use a photo of your wrist instead."));
        else if (err && err.name === "NotFoundError") say(T("No camera was found. Use a photo of your wrist instead."));
        else if (!landmarker) say(T("Sorry, Try It On couldn’t start on this device."));
      });
  }

  /* ---------- Photo ---------- */
  function usePhoto(file) {
    if (!file) return;
    stopCamera();
    var img = new Image();
    img.onload = function () {
      mode = "photo"; pose = null; still = img;
      var max = 1600, k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      fit(Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k));
      startBox.hidden = true; tools.hidden = false;
      root.querySelector("[data-flip]").hidden = true;
      draw();
      loadTracker().then(function (lm) {
        return lm.setOptions({ runningMode: "IMAGE" }).then(function () {
          var res = lm.detect(canvasFromImage(img));
          if (res.landmarks && res.landmarks.length) {
            pose = placeFrom(res.landmarks[0], realHand(res));
            say("");
          } else {
            say(T("We couldn’t find a wrist in this photo. Try one with your whole hand in view, in good light."));
          }
          draw();
          return lm.setOptions({ runningMode: "VIDEO" });
        });
      }).catch(function () {});
    };
    img.src = URL.createObjectURL(file);
  }
  function canvasFromImage(img) {
    var c = document.createElement("canvas");
    c.width = canvas.width; c.height = canvas.height;
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c;
  }

  /* ---------- Take a photo ---------- */
  function snap() {
    if (!mode) return;
    canvas.toBlob(function (blob) {
      if (!blob) return;
      var name = "vaurel-" + current.id + ".jpg";
      var file = window.File ? new File([blob], name, { type: "image/jpeg" }) : null;
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: "Vaurel " + current.name }).catch(function () {});
        return;
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      say(T("Your photo is saved."));
    }, "image/jpeg", 0.92);
  }

  root.querySelector("[data-camera]").addEventListener("click", startCamera);
  root.querySelector("[data-flip]").addEventListener("click", function () { facing = facing === "user" ? "environment" : "user"; startCamera(); });
  root.querySelector("[data-snap]").addEventListener("click", snap);
  root.querySelectorAll("[data-upload]").forEach(function (input) {
    input.addEventListener("change", function () { usePhoto(input.files && input.files[0]); input.value = ""; });
  });
  window.addEventListener("pagehide", stopCamera);
  document.addEventListener("visibilitychange", function () { if (document.hidden && mode === "camera") { stopCamera(); mode = null; startBox.hidden = false; tools.hidden = true; } });

  fit(1280, 720);
  say("");
  renderPicker();
  // For testing: expose the drawing state
  window.VAUREL_TRYON = { pose: function () { return pose; }, watch: function () { return current.id; }, ready: function () { return !!landmarker; } };
})();
