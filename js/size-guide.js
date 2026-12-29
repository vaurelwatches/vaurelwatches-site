/* ==========================================================================
   Vaurel — Size Guide (size-guide.html)
   Draws the men's and women's watches at their true size, from the sizes in
   js/products.js (VAUREL_SIZES). Screens differ, so the visitor first matches
   a bank card outline (85.6 × 54 mm) with a slider; the setting is remembered.
   Then they choose their wrist size and see both watches on it, with advice.
   ========================================================================== */
(function () {
  "use strict";
  var root = document.querySelector("[data-size-guide]");
  var sizes = window.VAUREL_SIZES;
  if (!root || !sizes) return;

  var KEY = "vaurel-screen-scale";
  var CSS_PX_PER_MM = 96 / 25.4;          // what browsers assume; real screens vary
  var CARD = { w: 85.6, h: 53.98, r: 3.18 };
  var NS = "http://www.w3.org/2000/svg";

  var scaleInput = root.querySelector("[data-scale]");
  var wristInput = root.querySelector("[data-wrist]");
  var wristOut = root.querySelector("[data-wrist-out]");
  var cardSvg = root.querySelector("[data-card]");
  var scene = root.querySelector("[data-scene]");
  var verdicts = root.querySelector("[data-verdicts]");

  function read() { try { return parseFloat(localStorage.getItem(KEY)); } catch (e) { return NaN; } }
  function save(v) { try { localStorage.setItem(KEY, String(v)); } catch (e) {} }
  var scale = read();
  if (!(scale > 0.5 && scale < 2)) scale = 1;
  scaleInput.value = scale;

  // 1 mm on screen, in CSS pixels. Printing uses real millimetres instead (see css).
  function setScale(v) {
    scale = v;
    root.style.setProperty("--mm", (CSS_PX_PER_MM * scale).toFixed(4) + "px");
  }

  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }
  function sized(svg, wmm, hmm) {
    svg.setAttribute("viewBox", "0 0 " + wmm + " " + hmm);
    svg.style.setProperty("--w", wmm);
    svg.style.setProperty("--h", hmm);
  }

  // The bank card outline for step 1
  function drawCard() {
    cardSvg.innerHTML = "";
    sized(cardSvg, CARD.w + 2, CARD.h + 2);
    el("rect", { x: 1, y: 1, width: CARD.w, height: CARD.h, rx: CARD.r, class: "size-card-outline" }, cardSvg);
    el("rect", { x: 9, y: 18, width: 12, height: 9, rx: 1.5, class: "size-card-chip" }, cardSvg);
    var t = el("text", { x: CARD.w / 2 + 1, y: CARD.h - 8, "text-anchor": "middle", class: "size-card-text" }, cardSvg);
    t.textContent = T("Bank card");
  }

  // A Vaurel, drawn from its sizes. cx, cy: centre of the case, in mm.
  function drawWatch(parent, s, cx, cy, bandTop, bandBottom, tone) {
    var g = el("g", { class: "size-watch size-watch--" + tone }, parent);
    var strapTop = Math.min(bandTop - 4, cy - s.lugToLug / 2 - 6);
    var strapBottom = Math.max(bandBottom + 4, cy + s.lugToLug / 2 + 6);
    el("rect", { x: cx - s.strap / 2, y: strapTop, width: s.strap, height: strapBottom - strapTop, rx: 1.5, class: "size-strap" }, g);
    var lugW = Math.min(s.width - 2, s.strap + 3.5);
    el("rect", { x: cx - lugW / 2, y: cy - s.lugToLug / 2, width: lugW, height: s.lugToLug, rx: 1.2, class: "size-lugs" }, g);
    el("rect", { x: cx + s.width / 2 - 0.4, y: cy - s.height * 0.07, width: s.width * 0.065, height: s.height * 0.14, rx: 0.6, class: "size-crown" }, g);
    el("rect", { x: cx - s.width / 2, y: cy - s.height / 2, width: s.width, height: s.height, rx: s.width * 0.07, class: "size-case" }, g);
    var dialH = Math.min(s.dial, s.height - 4);
    var dialW = s.width * 0.8;
    el("rect", { x: cx - dialW / 2, y: cy - dialH / 2, width: dialW, height: dialH, rx: 0.8, class: "size-dial" }, g);
    // The signature V, opening onto the movement
    var vx = cx - dialW * 0.32, vt = cy - dialH * 0.18, vb = cy + dialH * 0.38;
    el("path", { d: "M" + vx + " " + vt + " L" + (cx - dialW * 0.08) + " " + vb + " L" + (cx + dialW * 0.18) + " " + (cy - dialH * 0.02), class: "size-v" }, g);
    el("path", { d: "M" + cx + " " + (cy - dialH * 0.36) + " l" + (-dialW * 0.05) + " " + (-dialH * 0.07) + " M" + cx + " " + (cy - dialH * 0.36) + " l" + (dialW * 0.05) + " " + (-dialH * 0.07), class: "size-v size-v--small" }, g);
    // Hands at ten past ten
    el("path", { d: "M" + cx + " " + cy + " L" + (cx - dialW * 0.26) + " " + (cy - dialH * 0.16), class: "size-hand" }, g);
    el("path", { d: "M" + cx + " " + cy + " L" + (cx + dialW * 0.36) + " " + (cy - dialH * 0.24), class: "size-hand" }, g);
    el("circle", { cx: cx, cy: cy, r: 0.7, class: "size-pin" }, g);
    return g;
  }

  function label(parent, x, y, text, cls) {
    var t = el("text", { x: x, y: y, "text-anchor": "middle", class: cls || "size-label" }, parent);
    t.textContent = text;
  }

  function fmt(n) {
    var lang = (window.VAUREL_LANGUAGE || {}).lang || "en";
    return new Intl.NumberFormat(lang === "ar" ? "en" : lang, { maximumFractionDigits: 1 }).format(n);
  }

  // How a watch sits: its lug to lug against the top of the wrist
  function verdict(s, wristWidth) {
    var r = s.lugToLug / wristWidth;
    if (r <= 0.78) return T("A refined, classic fit, with room to spare.");
    if (r <= 0.95) return T("A comfortable fit, sitting neatly on top of the wrist.");
    if (r <= 1.05) return T("A bold fit: the case reaches the edges of your wrist.");
    return T("Larger than the top of your wrist: the smaller size may suit you better.");
  }

  function drawScene() {
    var cm = parseFloat(wristInput.value);
    // The top of the wrist is about 37% of its circumference (an oval, seen from above)
    var wristWidth = cm * 10 * 0.366;
    var h = Math.max(wristWidth, sizes.men.lugToLug) + 26;
    var w = 130;
    scene.querySelectorAll(":not(desc)").forEach(function (n) { n.remove(); });
    sized(scene, w, h);
    var top = (h - wristWidth) / 2 - 2, bottom = top + wristWidth;
    el("rect", { x: 0, y: top, width: w, height: wristWidth, rx: wristWidth * 0.12, class: "size-wrist" }, scene);
    var cy = top + wristWidth / 2;
    drawWatch(scene, sizes.men, 36, cy, top, bottom, "men");
    drawWatch(scene, sizes.women, 96, cy, top, bottom, "women");
    label(scene, 36, h - 2.5, T("Men’s · {n} mm", { n: fmt(sizes.men.lugToLug) }));
    label(scene, 96, h - 2.5, T("Women’s · {n} mm", { n: fmt(sizes.women.lugToLug) }));
    wristOut.textContent = T("{cm} cm ({inches} in)", { cm: fmt(cm), inches: fmt(cm / 2.54) });
    verdicts.innerHTML =
      '<p><strong>' + T("Men’s") + "</strong> " + verdict(sizes.men, wristWidth) + "</p>" +
      '<p><strong>' + T("Women’s") + "</strong> " + verdict(sizes.women, wristWidth) + "</p>";
  }

  function fillTable() {
    var table = root.querySelector("[data-size-table]");
    var rows = [
      [T("Case width"), "width"], [T("Case height"), "height"], [T("Lug to lug"), "lugToLug"], [T("Strap width"), "strap"],
    ];
    table.insertAdjacentHTML("beforeend",
      '<thead><tr><td></td><th scope="col">' + T("Men’s") + '</th><th scope="col">' + T("Women’s") + "</th></tr></thead><tbody>" +
      rows.map(function (r) {
        return '<tr><th scope="row">' + r[0] + "</th><td>" + T("{n} mm", { n: fmt(sizes.men[r[1]]) }) + "</td><td>" + T("{n} mm", { n: fmt(sizes.women[r[1]]) }) + "</td></tr>";
      }).join("") + "</tbody>");
  }

  setScale(scale);
  drawCard();
  fillTable();
  drawScene();
  scaleInput.addEventListener("input", function () { setScale(parseFloat(scaleInput.value)); save(scale); });
  wristInput.addEventListener("input", drawScene);
  root.querySelector("[data-reset]").addEventListener("click", function () {
    scaleInput.value = 1; setScale(1); save(1);
  });
  root.querySelector("[data-print]").addEventListener("click", function () { window.print(); });
})();
