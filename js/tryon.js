/* ==========================================================================
   Vaurel — Try It On (tryon.html?id=<watch>)
   Shows a Vaurel on the visitor's own wrist, through their camera or in a
   photo of their wrist. Google's MediaPipe hand tracker (vendor/mediapipe,
   loaded only when needed) finds the wrist and hand; the watch cut-out
   (tools/cutouts.py) is placed across the wrist at true size, estimated from
   the size of the hand, with a moving second hand and a beating balance
   wheel. Visitors can rotate it, resize it and drag it. Everything runs on
   the visitor's device.
   ========================================================================== */
(function () {
  "use strict";
  var root = document.querySelector("[data-tryon]");
  var shop = window.VAUREL_SHOP;
  var cutouts = window.VAUREL_TRYON_CUTOUTS || {};
  var sizes = window.VAUREL_SIZES || {};
  var products = (window.VAUREL_PRODUCTS || []).filter(function (p) { return cutouts[p.id]; });
  if (!root || !shop || !products.length) return;

  // Average adult hand, as the tracker measures it (between the joint centres), in mm:
  // knuckles = index to little finger knuckle, palm = wrist to middle finger knuckle.
  // A tilted hand looks smaller in one of the two, so the larger estimate is used.
  var HAND = { men: { knuckles: 64, palm: 80 }, women: { knuckles: 57, palm: 72 } };
  var WRIST_OFFSET_MM = 25;      // the watch sits this far up the arm from the wrist crease
  var SMOOTH = 0.35;             // 0..1: how quickly the watch follows the wrist
  var BEATS = 6;                 // Miyota 8N24 and 6T28: 21,600 beats an hour, 6 a second
  var BALANCE_HZ = 3;            // the balance wheel swings back and forth 3 times a second
  var SIZE_KEY = "vaurel-tryon-size";
  var CUTOUT_VERSION = 3;        // raise after running tools/cutouts.py again, so browsers fetch the new cut-outs

  var video = root.querySelector("[data-video]");
  var canvas = root.querySelector("[data-canvas]");
  var ctx = canvas.getContext("2d");
  var startBox = root.querySelector("[data-start]");
  var statusEl = root.querySelector("[data-status]");
  var tools = root.querySelector("[data-tools]");
  var adjust = root.querySelector("[data-adjust]");
  var hint = root.querySelector("[data-hint]");
  var list = root.querySelector("[data-watches]");

  var params = new URLSearchParams(location.search);
  var current = shop.find(params.get("id")) || products[0];
  if (!cutouts[current.id]) current = products[0];
  var collection = current.collection;
  var images = {}, levels = {};
  var landmarker = null, loading = null, mode = null;   // mode: "camera" or "photo"
  var stream = null, facing = "user", still = null, pose = null, rafId = 0, lastVideoTime = -1;
  var turns = 0, offset = { x: 0, y: 0 };
  var sizeK = Number(localStorage.getItem(SIZE_KEY)) || 1;
  var lastPlace = null;          // where the watch was last drawn (for dragging)

  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function say(text) { statusEl.textContent = text || ""; statusEl.hidden = !text; }
  function asset(p) { return window.VAUREL_ASSET ? window.VAUREL_ASSET(p) : p; }

  function cutoutFor(p) {
    if (!images[p.id]) {
      var img = new Image();
      img.decoding = "async";
      img.src = asset("images/watches/" + p.id + "/tryon.webp?v=" + CUTOUT_VERSION);
      images[p.id] = img;
    }
    return images[p.id];
  }

  // Sharp drawing: shrinking a big image a lot in one step looks soft and jagged, so keep
  // copies at half, quarter… size and shrink from the nearest one.
  function levelFor(id, img, targetWidth) {
    var set = levels[id];
    if (!set) {
      set = levels[id] = [img];
      var src = img;
      while (src.width > 120) {
        var c = document.createElement("canvas");
        c.width = Math.ceil(src.width / 2); c.height = Math.ceil(src.height / 2);
        var g = c.getContext("2d");
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
        g.drawImage(src, 0, 0, c.width, c.height);
        set.push(c);
        src = c;
      }
    }
    var best = set[0];
    for (var i = 0; i < set.length; i++) if (set[i].width >= targetWidth) best = set[i];
    return best;
  }

  /* ---------- Watch picker and details ---------- */
  function renderPicker() {
    root.querySelectorAll("[data-collection]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-collection") === collection ? "true" : "false");
    });
    list.innerHTML = products.filter(function (p) { return p.collection === collection; }).map(function (p) {
      var on = p.id === current.id;
      return '<li><button type="button" class="tryon-watch' + (on ? " is-current" : "") + '" data-watch="' + p.id + '" aria-pressed="' + on + '">' +
        '<img src="' + asset("images/watches/" + p.id + "/tryon.webp?v=" + CUTOUT_VERSION) + '" alt="" width="60" height="130" loading="lazy">' +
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

  /* ---------- Rotate, size, move ---------- */
  function showSize() {
    root.querySelector("[data-size-label]").textContent = T("Size {n}%", { n: Math.round(sizeK * 100) });
  }
  root.querySelector("[data-rotate]").addEventListener("click", function () { turns = (turns + 1) % 4; });
  root.querySelectorAll("[data-size]").forEach(function (b) {
    b.addEventListener("click", function () {
      sizeK = Math.min(1.6, Math.max(0.6, Math.round((sizeK + 0.05 * Number(b.getAttribute("data-size"))) * 100) / 100));
      try { localStorage.setItem(SIZE_KEY, String(sizeK)); } catch (err) { /* private browsing */ }
      showSize();
    });
  });
  root.querySelector("[data-reset]").addEventListener("click", function () {
    turns = 0; offset = { x: 0, y: 0 }; sizeK = 1;
    try { localStorage.removeItem(SIZE_KEY); } catch (err) { /* private browsing */ }
    showSize();
  });
  // Drag the watch to move it (it then keeps following the wrist, moved by that much)
  var drag = null;
  function toCanvas(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * canvas.width / r.width, y: (e.clientY - r.top) * canvas.height / r.height };
  }
  canvas.addEventListener("pointerdown", function (e) {
    if (!lastPlace) return;
    drag = { start: toCanvas(e), from: { x: offset.x, y: offset.y } };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!drag) return;
    var p = toCanvas(e);
    offset = { x: drag.from.x + p.x - drag.start.x, y: drag.from.y + p.y - drag.start.y };
  });
  ["pointerup", "pointercancel"].forEach(function (t) { canvas.addEventListener(t, function () { drag = null; }); });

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
  // From the hand landmarks: the watch's centre, which way its 12 o'clock points, and pixels per mm
  // (all in the camera picture's own pixels, before any mirroring on screen).
  function placeFrom(lms) {
    var W = canvas.width, H = canvas.height;
    function pt(i) { return { x: lms[i].x * W, y: lms[i].y * H }; }
    var wrist = pt(0), middle = pt(9), index = pt(5), pinky = pt(17);
    var dx = wrist.x - middle.x, dy = wrist.y - middle.y;
    var palm = Math.hypot(dx, dy) || 1;
    var up = { x: dx / palm, y: dy / palm };             // from the hand towards the elbow
    var hand = HAND[current.collection] || HAND.men;
    var knuckles = Math.hypot(index.x - pinky.x, index.y - pinky.y);
    var pxPerMm = Math.max(knuckles / hand.knuckles, palm / hand.palm);
    if (!(pxPerMm > 0.2)) return null;
    // A watch is read with 12 o'clock pointing away from you, which is the little finger side of the
    // wrist, whichever wrist it's on and however the phone is held. So 12 o'clock points across the
    // forearm, towards the little finger.
    var across = { x: -up.y, y: up.x };
    if ((pinky.x - index.x) * across.x + (pinky.y - index.y) * across.y < 0) across = { x: up.y, y: -up.x };
    return {
      x: wrist.x + up.x * WRIST_OFFSET_MM * pxPerMm, y: wrist.y + up.y * WRIST_OFFSET_MM * pxPerMm,
      tx: across.x, ty: across.y, pxPerMm: pxPerMm,
    };
  }

  function smoothInto(next) {
    if (!next) return;
    if (!pose || mode === "photo") { pose = next; return; }
    var k = SMOOTH;
    var tx = pose.tx + (next.tx - pose.tx) * k, ty = pose.ty + (next.ty - pose.ty) * k, n = Math.hypot(tx, ty) || 1;
    pose = {
      x: pose.x + (next.x - pose.x) * k, y: pose.y + (next.y - pose.y) * k,
      tx: tx / n, ty: ty / n, pxPerMm: pose.pxPerMm + (next.pxPerMm - pose.pxPerMm) * k,
    };
  }

  /* ---------- Drawing ---------- */
  function drawWatch(now) {
    var img = cutoutFor(current), info = cutouts[current.id];
    var mm = (sizes[current.collection] || {}).width;
    lastPlace = null;
    if (!pose || !img.complete || !img.naturalWidth || !info || !mm) return;
    var mirror = mode === "camera" && facing === "user";
    var x = (mirror ? canvas.width - pose.x : pose.x) + offset.x;
    var y = pose.y + offset.y;
    var tx = mirror ? -pose.tx : pose.tx, ty = pose.ty;
    // Turn the picture (12 o'clock at its top) so 12 o'clock points along (tx, ty), plus the visitor's turns
    var angle = Math.atan2(tx, -ty) + turns * Math.PI / 2;
    var scale = (mm * pose.pxPerMm * sizeK) / info.caseWidth;
    var src = levelFor(current.id, img, info.width * scale);
    lastPlace = { x: x, y: y };

    ctx.save();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.translate(-info.cx, -info.cy);
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = 16 * scale;
    ctx.shadowOffsetY = 5 * scale;
    ctx.drawImage(src, 0, 0, info.width, info.height);
    ctx.shadowColor = "transparent";

    // The balance wheel in the open heart swings back and forth
    if (info.balance) {
      var bx = info.balance[0], by = info.balance[1], br = info.balance[2] * 1.15;
      ctx.save();
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.clip();
      ctx.translate(bx, by);
      ctx.rotate(Math.PI * 0.85 * Math.sin(now / 1000 * Math.PI * 2 * BALANCE_HZ));
      ctx.translate(-bx, -by);
      ctx.drawImage(src, 0, 0, info.width, info.height);
      ctx.restore();
    }

    // The second hand, at the real time, moving 6 times a second like the automatic movement
    if (info.pin) {
      var t = new Date(Date.now());
      var secs = t.getSeconds() + Math.floor(t.getMilliseconds() / (1000 / BEATS)) / BEATS;
      var a = secs / 60 * Math.PI * 2;
      var dir = { x: Math.sin(a), y: -Math.cos(a) };
      var px = info.pin[0], py = info.pin[1];
      var tip = Math.hypot(info.tip[0] - px, info.tip[1] - py), tail = Math.hypot(info.tail[0] - px, info.tail[1] - py);
      var w = info.hand;
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";      // its shadow on the dial
      ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(px - dir.x * tail + w, py - dir.y * tail + w * 1.5); ctx.lineTo(px + dir.x * tip + w, py + dir.y * tip + w * 1.5); ctx.stroke();
      ctx.strokeStyle = info.handColour || "#e6b8a0";
      ctx.beginPath(); ctx.moveTo(px - dir.x * tail, py - dir.y * tail); ctx.lineTo(px + dir.x * tip, py + dir.y * tip); ctx.stroke();
      ctx.lineWidth = w * 2.2;                       // the counterweight
      ctx.beginPath(); ctx.moveTo(px - dir.x * tail, py - dir.y * tail); ctx.lineTo(px - dir.x * tail * 0.45, py - dir.y * tail * 0.45); ctx.stroke();
      ctx.fillStyle = info.handColour || "#e6b8a0";
      ctx.beginPath(); ctx.arc(px, py, w * 1.9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function draw(now) {
    var source = mode === "photo" ? still : video;
    if (!source) return;
    var mirror = mode === "camera" && facing === "user";
    ctx.save();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    if (mirror) { ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    ctx.restore();
    drawWatch(now || performance.now());
    var showAdjust = !!pose;
    adjust.hidden = !showAdjust; hint.hidden = !showAdjust;
  }

  // Draw at the screen's full sharpness: at least as many pixels as the stage shows on this screen
  function fit(w, h) {
    var stage = root.querySelector("[data-stage]");
    stage.style.setProperty("--ratio", w + " / " + h);
    var shown = stage.getBoundingClientRect().width * (window.devicePixelRatio || 1);
    var k = Math.min(Math.max(1, shown / w), 2600 / Math.max(w, h));   // never more than 2600 pixels across
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
  }

  function loop(now) {
    if (!mode) return;
    if (mode === "camera" && video.readyState >= 2 && landmarker && video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      var res = landmarker.detectForVideo(video, performance.now());
      if (res.landmarks && res.landmarks.length) {
        smoothInto(placeFrom(res.landmarks[0]));
        say("");
      } else {
        pose = null;
        say(T("Hold your wrist up to the camera, with your whole hand in view."));
      }
    }
    draw(now);
    rafId = requestAnimationFrame(loop);
  }
  function run() { cancelAnimationFrame(rafId); rafId = requestAnimationFrame(loop); }

  /* ---------- Camera ---------- */
  function stopCamera() {
    cancelAnimationFrame(rafId);
    if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    stream = null;
  }

  function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      say(T("Your browser can’t open the camera here. Use a photo of your wrist instead."));
      return;
    }
    stopCamera();
    say(T("Opening your camera…"));
    navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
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
        run();
        return loadTracker();
      })
      .then(function () { say(T("Hold your wrist up to the camera, with your whole hand in view.")); })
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
      mode = "photo"; pose = null; still = img; offset = { x: 0, y: 0 };
      fit(img.naturalWidth, img.naturalHeight);
      startBox.hidden = true; tools.hidden = false;
      root.querySelector("[data-flip]").hidden = true;
      run();
      loadTracker().then(function (lm) {
        return lm.setOptions({ runningMode: "IMAGE" }).then(function () {
          var res = lm.detect(canvasFromImage(img));
          if (res.landmarks && res.landmarks.length) {
            pose = placeFrom(res.landmarks[0]);
            say("");
          } else {
            say(T("We couldn’t find a wrist in this photo. Try one with your whole hand in view, in good light."));
          }
          return lm.setOptions({ runningMode: "VIDEO" });
        });
      }).catch(function () {});
    };
    img.src = URL.createObjectURL(file);
  }
  function canvasFromImage(img) {
    var c = document.createElement("canvas");
    var k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));   // the tracker works on a smaller copy
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c;
  }

  /* ---------- Take a photo ---------- */
  function snap() {
    if (!mode) return;
    draw();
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
    }, "image/jpeg", 0.95);
  }

  root.querySelector("[data-camera]").addEventListener("click", startCamera);
  root.querySelector("[data-flip]").addEventListener("click", function () { facing = facing === "user" ? "environment" : "user"; startCamera(); });
  root.querySelector("[data-snap]").addEventListener("click", snap);
  root.querySelectorAll("[data-upload]").forEach(function (input) {
    input.addEventListener("change", function () { usePhoto(input.files && input.files[0]); input.value = ""; });
  });
  window.addEventListener("pagehide", stopCamera);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && mode === "camera") { stopCamera(); mode = null; pose = null; startBox.hidden = false; tools.hidden = true; adjust.hidden = true; hint.hidden = true; }
  });

  canvas.width = 1280; canvas.height = 720;
  say("");
  showSize();
  renderPicker();
  // For testing: the drawing state
  window.VAUREL_TRYON = {
    pose: function () { return pose; }, watch: function () { return current.id; }, ready: function () { return !!landmarker; },
    placed: function () { return lastPlace && { x: lastPlace.x, y: lastPlace.y, turns: turns, size: sizeK, canvas: [canvas.width, canvas.height] }; },
  };
})();
