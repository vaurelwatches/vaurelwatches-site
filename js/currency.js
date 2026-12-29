/* ==========================================================================
   Vaurel — prices in the visitor's currency
   Every price on the site is marked with its US dollar amount
   (<span data-usd="1395">). This file shows it in the visitor's currency:
     1. the currency they picked in the header menu (remembered), or
     2. the currency of where they are (from their device's time zone), or
     3. the currency of their language's country (e.g. en-GB = pounds).
   Orders are still charged in US dollars, so other currencies are shown as
   approximate ("≈ €1,290"), using today's European Central Bank rates.
   ========================================================================== */
(function () {
  "use strict";

  var RATES_URL = "https://api.frankfurter.dev/v1/latest?base=USD";
  var STORE_PICK = "vaurel-currency";
  var STORE_RATES = "vaurel-rates";
  var RATES_MAX_AGE = 12 * 3600 * 1000;

  // Backup rates (USD 1 = ...), used only until today's rates arrive.
  // Gulf currencies are fixed to the US dollar, so they are always exact.
  var PEGGED = { AED: 3.6725, SAR: 3.75, QAR: 3.64, BHD: 0.376, OMR: 0.3845, JOD: 0.709 };
  var BACKUP = {
    EUR: 0.92, GBP: 0.79, CAD: 1.37, AUD: 1.52, NZD: 1.67, CHF: 0.88, JPY: 152, CNY: 7.2, HKD: 7.8,
    SGD: 1.34, KRW: 1380, INR: 84, MXN: 18.5, BRL: 5.6, SEK: 10.6, NOK: 10.8, DKK: 6.9, PLN: 4.0,
    CZK: 23.3, HUF: 365, RON: 4.6, TRY: 34, ILS: 3.7, ZAR: 18.2, THB: 35, MYR: 4.5, IDR: 15800,
    PHP: 57, ISK: 138, KWD: 0.307,
  };

  // Where the visitor is: time zone -> currency
  var EURO_ZONES = "Vienna Brussels Zagreb Tallinn Helsinki Mariehamn Paris Berlin Busingen Athens Dublin Rome Riga Vilnius Luxembourg Malta Amsterdam Lisbon Bratislava Ljubljana Madrid Sofia Monaco Vatican San_Marino Andorra Podgorica".split(" ");
  var ZONES = {
    "Europe/London": "GBP", "Europe/Belfast": "GBP", "Europe/Jersey": "GBP", "Europe/Guernsey": "GBP", "Europe/Isle_of_Man": "GBP",
    "Europe/Zurich": "CHF", "Europe/Vaduz": "CHF", "Europe/Oslo": "NOK", "Europe/Stockholm": "SEK", "Europe/Copenhagen": "DKK",
    "Europe/Warsaw": "PLN", "Europe/Prague": "CZK", "Europe/Budapest": "HUF", "Europe/Bucharest": "RON", "Europe/Istanbul": "TRY",
    "Atlantic/Reykjavik": "ISK", "Atlantic/Canary": "EUR", "Atlantic/Madeira": "EUR", "Atlantic/Azores": "EUR", "Africa/Ceuta": "EUR", "Asia/Nicosia": "EUR", "Asia/Famagusta": "EUR",
    "Asia/Tokyo": "JPY", "Asia/Seoul": "KRW", "Asia/Shanghai": "CNY", "Asia/Chongqing": "CNY", "Asia/Urumqi": "CNY", "Asia/Hong_Kong": "HKD",
    "Asia/Singapore": "SGD", "Asia/Kuala_Lumpur": "MYR", "Asia/Kuching": "MYR", "Asia/Bangkok": "THB", "Asia/Jakarta": "IDR", "Asia/Makassar": "IDR",
    "Asia/Jayapura": "IDR", "Asia/Pontianak": "IDR", "Asia/Manila": "PHP", "Asia/Kolkata": "INR", "Asia/Calcutta": "INR", "Asia/Jerusalem": "ILS",
    "Asia/Tel_Aviv": "ILS", "Asia/Dubai": "AED", "Asia/Riyadh": "SAR", "Asia/Qatar": "QAR", "Asia/Bahrain": "BHD", "Asia/Muscat": "OMR",
    "Asia/Kuwait": "KWD", "Asia/Amman": "JOD", "Pacific/Auckland": "NZD", "Pacific/Chatham": "NZD", "Africa/Johannesburg": "ZAR",
    "America/Toronto": "CAD", "America/Vancouver": "CAD", "America/Edmonton": "CAD", "America/Winnipeg": "CAD", "America/Halifax": "CAD",
    "America/St_Johns": "CAD", "America/Regina": "CAD", "America/Moncton": "CAD", "America/Whitehorse": "CAD", "America/Yellowknife": "CAD",
    "America/Iqaluit": "CAD", "America/Glace_Bay": "CAD", "America/Goose_Bay": "CAD", "America/Dawson_Creek": "CAD", "America/Montreal": "CAD",
    "America/Mexico_City": "MXN", "America/Cancun": "MXN", "America/Monterrey": "MXN", "America/Tijuana": "MXN", "America/Merida": "MXN",
    "America/Chihuahua": "MXN", "America/Hermosillo": "MXN", "America/Mazatlan": "MXN", "America/Bahia_Banderas": "MXN", "America/Matamoros": "MXN",
    "America/Sao_Paulo": "BRL", "America/Bahia": "BRL", "America/Fortaleza": "BRL", "America/Recife": "BRL", "America/Manaus": "BRL",
    "America/Belem": "BRL", "America/Cuiaba": "BRL", "America/Campo_Grande": "BRL", "America/Maceio": "BRL", "America/Porto_Velho": "BRL",
  };
  EURO_ZONES.forEach(function (city) { ZONES["Europe/" + city] = "EUR"; });

  // Language country -> currency (backup when the time zone isn't known)
  var COUNTRIES = {
    US: "USD", CA: "CAD", MX: "MXN", BR: "BRL", GB: "GBP", CH: "CHF", LI: "CHF", NO: "NOK", SE: "SEK", DK: "DKK", PL: "PLN",
    CZ: "CZK", HU: "HUF", RO: "RON", TR: "TRY", IS: "ISK", JP: "JPY", KR: "KRW", CN: "CNY", HK: "HKD", SG: "SGD", MY: "MYR",
    TH: "THB", ID: "IDR", PH: "PHP", IN: "INR", IL: "ILS", AE: "AED", SA: "SAR", QA: "QAR", BH: "BHD", OM: "OMR", KW: "KWD",
    JO: "JOD", AU: "AUD", NZ: "NZD", ZA: "ZAR",
  };
  "AT BE HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES BG MC SM VA AD ME".split(" ").forEach(function (c) { COUNTRIES[c] = "EUR"; });
  if (!ZONES["Australia/Sydney"]) ["Sydney", "Melbourne", "Brisbane", "Perth", "Adelaide", "Hobart", "Darwin", "Canberra", "Lord_Howe", "Broken_Hill", "Lindeman", "Eucla"].forEach(function (c) { ZONES["Australia/" + c] = "AUD"; });

  var CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "NZD", "CHF", "JPY", "CNY", "HKD", "SGD", "KRW", "INR", "AED", "SAR", "QAR", "KWD", "BHD", "OMR", "JOD", "MXN", "BRL", "SEK", "NOK", "DKK", "PLN", "CZK", "HUF", "RON", "TRY", "ILS", "ZAR", "THB", "MYR", "IDR", "PHP", "ISK"];

  function store(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value);
    } catch (e) { return null; }
  }

  function detect() {
    var picked = store(STORE_PICK);
    if (picked && CURRENCIES.indexOf(picked) !== -1) return picked;
    try {
      var zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      if (ZONES[zone]) return ZONES[zone];
      if (/^America\/|^Pacific\/Honolulu|^US\//.test(zone)) return "USD";
    } catch (e) {}
    var langs = navigator.languages || [navigator.language || ""];
    for (var i = 0; i < langs.length; i++) {
      var m = String(langs[i]).match(/[-_]([A-Za-z]{2})\b/);
      if (m && COUNTRIES[m[1].toUpperCase()]) return COUNTRIES[m[1].toUpperCase()];
    }
    return "USD";
  }

  var rates = Object.assign({ USD: 1 }, BACKUP, PEGGED);
  var ratesDate = null;
  try {
    var cached = JSON.parse(store(STORE_RATES) || "null");
    if (cached && cached.rates) { Object.assign(rates, cached.rates, PEGGED); ratesDate = cached.date; }
  } catch (e) {}

  var currency = detect();
  var lang = (navigator.languages && navigator.languages[0]) || navigator.language || "en-US";
  // On a translated page, write prices the way that language does
  var pageLang = (window.VAUREL_LANGUAGE || {}).lang || "en";
  if (pageLang !== "en" && lang.slice(0, 2).toLowerCase() !== pageLang) lang = pageLang;
  if (pageLang === "ar") lang = "en-US";   // "$845", "AED 3,100": how prices are usually written on Gulf shopping sites

  // Clean numbers: 3 significant figures for large amounts (€1,286 -> €1,290)
  function tidy(n) {
    var abs = Math.abs(n);
    if (abs < 1000) return Math.round(n);
    var step = Math.pow(10, Math.floor(Math.log10(abs)) - 2);
    return Math.round(n / step) * step;
  }

  var formatters = {};
  function fmt(code, amount) {
    if (!formatters[code]) {
      var f;
      try { f = new Intl.NumberFormat(lang, { style: "currency", currency: code, maximumFractionDigits: 0, minimumFractionDigits: 0 }); }
      catch (e) { f = new Intl.NumberFormat("en-US", { style: "currency", currency: code, maximumFractionDigits: 0 }); }
      // Avoid a bare "$" for other dollars (CA$, A$...), so nobody mistakes them for US dollars
      if (code !== "USD" && /(^|[^A-Z])\$/.test(f.format(1))) {
        f = new Intl.NumberFormat("en-US", { style: "currency", currency: code, maximumFractionDigits: 0 });
      }
      formatters[code] = f;
    }
    return formatters[code].format(amount);
  }

  function local(usd) {
    usd = Number(usd);
    if (currency === "USD" || !rates[currency]) return fmt("USD", usd);
    return fmt(currency, tidy(usd * rates[currency]));
  }

  // Show one marked price
  function paint(el) {
    var usd = el.getAttribute("data-usd");
    if (usd === null || usd === "") return;
    var approx = currency !== "USD" && el.getAttribute("data-approx") !== "no";
    var minus = el.getAttribute("data-minus") === "yes" ? "\u2212" : "";
    var text = (approx ? "\u2248\u00a0" : "") + minus + local(usd);
    if (el.textContent !== text) el.textContent = text;
    el.title = currency === "USD" ? "" : T("{price} (charged in US dollars)", { price: fmt("USD", Number(usd)) });
  }

  function paintAll(root) {
    (root || document).querySelectorAll("[data-usd]").forEach(paint);
    document.querySelectorAll("[data-currency-note]").forEach(function (note) {
      note.hidden = currency === "USD";
      var shopOn = window.VAUREL_SHOPIFY_CHECKOUT && window.VAUREL_SHOPIFY_CHECKOUT.on();
      note.textContent = currency === "USD" ? "" : shopOn
        ? T("Amounts in {currency} ({code}) are approximate. Secure checkout shows the exact amount in your currency.", { currency: name(currency), code: currency })
        : T("Prices are charged in US dollars. Amounts in {currency} ({code}) are approximate, at today\u2019s exchange rate.", { currency: name(currency), code: currency });
    });
    document.querySelectorAll(".currency-select select").forEach(function (s) { s.value = currency; });
  }

  var names;
  function name(code) {
    try { names = names || new Intl.DisplayNames([pageLang, "en"], { type: "currency" }); return names.of(code) || code; }
    catch (e) { return code; }
  }

  function symbol(code) {
    try {
      var parts = new Intl.NumberFormat("en-US", { style: "currency", currency: code, currencyDisplay: "narrowSymbol" }).formatToParts(1);
      var s = parts.filter(function (p) { return p.type === "currency"; })[0];
      return s ? s.value : "";
    } catch (e) { return ""; }
  }

  // Public helpers for the other scripts
  window.VAUREL_PRICE = {
    // HTML for a price; options.approx = false for crossed-out prices
    // options.minus = true for discounts ("≈ −€185")
    html: function (usd, options) {
      var noApprox = options && options.approx === false;
      var minus = options && options.minus;
      return '<span class="money" data-usd="' + Number(usd) + '"' + (noApprox ? ' data-approx="no"' : "") + (minus ? ' data-minus="yes"' : "") + ">" +
        (minus ? "\u2212" : "") + fmt("USD", Number(usd)) + "</span>";
    },
    // Put a price into an element (keeps it converted)
    set: function (el, usd) {
      el.setAttribute("data-usd", Number(usd));
      paint(el);
    },
    usd: function (usd) { return fmt("USD", Number(usd)); },
    local: local,
    currency: function () { return currency; },
  };

  // The currency menu, in the footer (the currency is chosen automatically; this is for changing it)
  function buildPicker() {
    document.querySelectorAll(".footer-bottom").forEach(function (actions) {
      if (actions.querySelector(".currency-select")) return;
      var wrap = document.createElement("label");
      wrap.className = "currency-select";
      var text = document.createElement("span");
      text.className = "currency-select-label";
      text.textContent = T("Currency");
      wrap.appendChild(text);
      var select = document.createElement("select");
      select.setAttribute("aria-label", T("Currency"));
      CURRENCIES.forEach(function (code) {
        var o = document.createElement("option");
        o.value = code;
        var sym = symbol(code);
        o.textContent = code + (sym && sym !== code ? " " + sym : "");
        select.appendChild(o);
      });
      select.addEventListener("change", function () {
        currency = select.value;
        store(STORE_PICK, currency);
        paintAll();
        window.dispatchEvent(new Event("vaurel:currency-change"));
      });
      wrap.appendChild(select);
      actions.insertBefore(wrap, actions.children[1] || null);
    });
  }

  // Keep prices converted as the bag and pages change
  var observer = new MutationObserver(function (changes) {
    changes.forEach(function (c) {
      if (c.type === "attributes") paint(c.target);
      c.addedNodes && c.addedNodes.forEach(function (n) {
        if (n.nodeType !== 1) return;
        if (n.hasAttribute("data-usd")) paint(n);
        paintAll(n);
      });
    });
  });

  function start() {
    buildPicker();
    paintAll();
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-usd"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  // Today's rates (European Central Bank, via Frankfurter), saved for 12 hours
  var fresh = false;
  try { fresh = JSON.parse(store(STORE_RATES) || "null").at > Date.now() - RATES_MAX_AGE; } catch (e) {}
  if (!fresh && window.fetch) {
    fetch(RATES_URL)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.rates) return;
        Object.assign(rates, d.rates, PEGGED);
        ratesDate = d.date;
        store(STORE_RATES, JSON.stringify({ rates: d.rates, date: d.date, at: Date.now() }));
        paintAll();
      })
      .catch(function () {});
  }
})();
