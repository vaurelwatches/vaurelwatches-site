/* ==========================================================================
   Vaurel — Watch Finder (finder.html)
   Four quick questions, then the best match and two alternatives.
   The case colour and dial come from js/products.js. Which dials count as
   light, dark or colourful, and which watches suit each occasion, are set
   below. Results can be shared: finder.html?for=her&case=rose&dial=light&wear=everyday
   ========================================================================== */
window.VAUREL_FINDER = {
  dials: {
    light: ["Ivory", "Silver", "Rose pink"],
    dark: ["Black", "Brown"],
    colour: ["Green", "Blue", "Rose pink"],
  },
  wear: {
    everyday: ["mens-espresso-brown", "mens-silver-ivory", "womens-blush-ivory", "womens-rose-pink", "womens-espresso-brown", "mens-midnight-blue"],
    formal: ["mens-obsidian-black", "mens-silver-ivory", "mens-midnight-blue", "womens-blush-ivory", "womens-midnight-blue"],
    evening: ["mens-obsidian-black", "mens-emerald-green", "womens-emerald-green", "womens-rose-pink", "womens-midnight-blue"],
  },
};

(function () {
  "use strict";
  var app = document.getElementById("finder");
  var shop = window.VAUREL_SHOP;
  var cfg = window.VAUREL_FINDER;
  if (!app || !shop || !cfg) return;
  var products = window.VAUREL_PRODUCTS || [];

  var QUESTIONS = [
    { key: "for", title: "Who is it for?", options: [
      { value: "me-men", label: "For me", note: "Men’s collection" },
      { value: "me-women", label: "For me", note: "Women’s collection" },
      { value: "him", label: "A gift for him" },
      { value: "her", label: "A gift for her" },
      { value: "any", label: "Not sure yet", note: "Show me both collections" },
    ] },
    { key: "case", title: "Which case colour?", options: [
      { value: "rose", label: "Warm rose gold-tone", note: "Soft and glowing", swatch: "rose" },
      { value: "steel", label: "Cool silver steel", note: "Crisp and polished", swatch: "steel" },
      { value: "any", label: "No preference" },
    ] },
    { key: "dial", title: "Which dial speaks to you?", options: [
      { value: "light", label: "Light and classic", note: "Ivory, silver, blush", swatch: "light" },
      { value: "dark", label: "Dark and bold", note: "Black, espresso", swatch: "dark" },
      { value: "colour", label: "Rich colour", note: "Emerald, midnight blue, rose", swatch: "colour" },
      { value: "any", label: "Surprise me" },
    ] },
    { key: "wear", title: "Where will it be worn most?", options: [
      { value: "everyday", label: "Every day", note: "Work, weekends, everything in between" },
      { value: "formal", label: "Office and formal", note: "Suits, meetings, black tie" },
      { value: "evening", label: "Evenings and occasions", note: "Dinners, celebrations, nights out" },
    ] },
  ];

  var answers = {};
  var step = 0;

  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function toneOf(p) { return /rose gold/i.test((p.details || {}).Case || "") ? "rose" : "steel"; }
  function dialOf(p) { return (p.details || {}).Dial || ""; }

  function score(p) {
    var s = 0, why = [];
    var dial = dialOf(p);
    if (answers["case"] && answers["case"] !== "any") {
      if (toneOf(p) === answers["case"]) { s += 3; why.push(answers["case"] === "rose" ? "a warm rose gold-tone case" : "a polished silver steel case"); }
    }
    if (answers.dial && answers.dial !== "any") {
      if ((cfg.dials[answers.dial] || []).indexOf(dial) !== -1) { s += 3; why.push((/^[aeiou]/i.test(dial) ? "an " : "a ") + dial.toLowerCase() + " dial"); }
    }
    if (answers.wear && (cfg.wear[answers.wear] || []).indexOf(p.id) !== -1) {
      s += 2;
      why.push({ everyday: "easy to wear every day", formal: "made for the office and formal dress", evening: "made for evenings out" }[answers.wear]);
    }
    if (p.featured) s += 0.5;   // gentle tie-break towards Signature Pieces
    return { p: p, s: s, why: why };
  }

  function matches() {
    var who = answers["for"];
    var list = products.filter(function (p) {
      if (who === "me-men" || who === "him") return p.collection === "men";
      if (who === "me-women" || who === "her") return p.collection === "women";
      return true;
    });
    return list.map(score).sort(function (a, b) { return b.s - a.s || products.indexOf(a.p) - products.indexOf(b.p); }).slice(0, 3);
  }

  function sentence(why) {
    if (!why.length) return "A beautiful all-rounder from the collection.";
    var last = why.length > 1 ? " and " + why[why.length - 1] : "";
    var text = (why.length > 1 ? why.slice(0, -1).join(", ") : why[0]) + last;
    return text.charAt(0).toUpperCase() + text.slice(1) + ".";
  }

  function progress() {
    var bar = app.querySelector(".finder-progress span");
    if (bar) bar.style.width = (step / QUESTIONS.length) * 100 + "%";
  }

  function renderQuestion() {
    var q = QUESTIONS[step];
    app.innerHTML =
      '<div class="finder-progress" aria-hidden="true"><span></span></div>' +
      '<p class="finder-step">Question ' + (step + 1) + " of " + QUESTIONS.length + "</p>" +
      '<h2 class="finder-title" tabindex="-1">' + esc(q.title) + "</h2>" +
      '<div class="finder-options" role="group" aria-label="' + esc(q.title) + '">' +
        q.options.map(function (o) {
          var on = answers[q.key] === o.value;
          return (
            '<button type="button" class="finder-option' + (on ? " is-selected" : "") + '" data-value="' + o.value + '" aria-pressed="' + on + '">' +
              (o.swatch ? '<span class="finder-swatch finder-swatch--' + o.swatch + '" aria-hidden="true"></span>' : "") +
              '<span class="finder-option-label">' + esc(o.label) + "</span>" +
              (o.note ? '<span class="finder-option-note">' + esc(o.note) + "</span>" : "") +
            "</button>"
          );
        }).join("") +
      "</div>" +
      (step > 0 ? '<button type="button" class="finder-back">&larr; Back</button>' : "");
    progress();
    app.querySelector(".finder-title").focus({ preventScroll: true });
  }

  function share() {
    var params = new URLSearchParams();
    QUESTIONS.forEach(function (q) { if (answers[q.key]) params.set(q.key, answers[q.key]); });
    return new URL("finder.html?" + params.toString(), location.href).href;
  }

  function renderResults() {
    var list = matches();
    var gift = answers["for"] === "him" || answers["for"] === "her";
    app.innerHTML =
      '<div class="finder-progress" aria-hidden="true"><span style="width:100%"></span></div>' +
      '<p class="finder-step">Your matches</p>' +
      '<h2 class="finder-title" tabindex="-1">' + (gift ? "The Perfect Gift" : "Your Vaurel") + "</h2>" +
      '<p class="finder-lead">' + (gift
        ? "Our picks for " + (answers["for"] === "him" ? "him" : "her") + ", with complimentary gift wrapping and a handwritten note at checkout."
        : "Based on your answers, these are the watches we think you&rsquo;ll love.") + "</p>" +
      '<div class="grid finder-results">' +
        list.map(function (m, i) {
          return (
            '<div class="finder-result">' +
              '<p class="finder-badge">' + (i === 0 ? "Best match" : "Also consider") + "</p>" +
              shop.cardHtml(m.p, "h3") +
              '<p class="finder-why">' + esc(sentence(m.why)) + "</p>" +
            "</div>"
          );
        }).join("") +
      "</div>" +
      '<div class="finder-actions">' +
        '<button type="button" class="btn finder-restart">Start Again</button>' +
        '<button type="button" class="btn finder-share">Copy Link to Results</button>' +
        '<a href="collection.html" class="btn">See the Full Collection</a>' +
      "</div>";
    app.querySelector(".finder-title").focus({ preventScroll: true });
    if (window.VAUREL_WISHLIST) window.VAUREL_WISHLIST.paint();
    if (history.replaceState) history.replaceState(null, "", share());
  }

  app.addEventListener("click", function (e) {
    var opt = e.target.closest(".finder-option");
    if (opt) {
      answers[QUESTIONS[step].key] = opt.getAttribute("data-value");
      step += 1;
      if (step >= QUESTIONS.length) renderResults(); else renderQuestion();
      app.scrollIntoView({ block: "start", behavior: "smooth" });
      return;
    }
    if (e.target.closest(".finder-back")) { step = Math.max(0, step - 1); renderQuestion(); return; }
    if (e.target.closest(".finder-restart")) {
      answers = {}; step = 0;
      if (history.replaceState) history.replaceState(null, "", "finder.html");
      renderQuestion();
      return;
    }
    var shareBtn = e.target.closest(".finder-share");
    if (shareBtn && navigator.clipboard) {
      navigator.clipboard.writeText(share()).then(function () {
        shareBtn.textContent = "Link Copied";
        setTimeout(function () { shareBtn.textContent = "Copy Link to Results"; }, 2000);
      }, function () {});
    }
  });

  // Shared results link
  var params = new URLSearchParams(location.search);
  var complete = QUESTIONS.every(function (q) {
    var v = params.get(q.key);
    return v && q.options.some(function (o) { return o.value === v; });
  });
  if (complete) {
    QUESTIONS.forEach(function (q) { answers[q.key] = params.get(q.key); });
    step = QUESTIONS.length;
    renderResults();
  } else {
    renderQuestion();
  }
})();
