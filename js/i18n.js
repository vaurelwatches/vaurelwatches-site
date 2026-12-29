/* ==========================================================================
   Vaurel — languages (English, French, Spanish, Arabic)
   The English pages are the originals. tools/i18n.py builds the translated
   pages in fr/, es/ and ar/, and a strings file for each (js/lang/xx.js)
   that sets window.VAUREL_I18N before this file runs.

   - T("English text", { n: 3 }) gives the text in the page's language,
     with {n} filled in. Missing translations show the English.
   - VAUREL_ASSET("images/...") gives the right path from any language folder.
   - Picks the visitor's language on their first visit (from their device),
     and adds the Language menu to the footer, next to the currency menu.
   This file loads in the <head>, without defer, so the first-visit switch
   happens before the page appears.
   ========================================================================== */
(function () {
  "use strict";

  var data = window.VAUREL_I18N || { lang: "en", dir: "ltr", base: "", strings: {} };
  var STORE = "vaurel-lang";
  var LANGS = [
    { code: "en", name: "English" },
    { code: "fr", name: "Fran\u00e7ais" },
    { code: "es", name: "Espa\u00f1ol" },
    { code: "ar", name: "\u0627\u0644\u0639\u0631\u0628\u064a\u0629" },
  ];
  var CODES = LANGS.map(function (l) { return l.code; });

  function T(text, vars) {
    var out = (data.strings && data.strings[text]) || text;
    if (vars) {
      out = out.replace(/\{(\w+)\}/g, function (m, key) {
        return Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : m;
      });
    }
    return out;
  }

  function asset(path) {
    if (!path || /^(?:[a-z]+:|\/|\.\.\/|#)/i.test(path)) return path;
    return (data.base || "") + path;
  }

  function store(value) {
    try {
      if (value === undefined) return localStorage.getItem(STORE);
      localStorage.setItem(STORE, value);
    } catch (e) { return null; }
  }

  // The same page in another language (from the "page not found" page: that language's Home page)
  function urlFor(code) {
    var file = document.documentElement.hasAttribute("data-no-language-switch") ? "index.html" : (location.pathname.split("/").pop() || "index.html");
    return (data.base || "") + (code === "en" ? "" : code + "/") + file + location.search + location.hash;
  }

  // Photos are shown as lighter .webp copies (tools/webp.py). If one can't load (a new photo
  // not converted yet, or a very old browser), show the original .jpg instead.
  document.addEventListener("error", function (e) {
    var img = e.target;
    if (!img || img.tagName !== "IMG" || img.getAttribute("data-jpg-fallback")) return;
    var src = img.currentSrc || img.src || "";
    if (!/\.webp(\?|$)/.test(src)) return;
    img.setAttribute("data-jpg-fallback", "1");
    if (img.srcset) img.srcset = img.srcset.replace(/\.webp/g, ".jpg");
    var picture = img.parentNode && img.parentNode.tagName === "PICTURE" ? img.parentNode : null;
    if (picture) picture.querySelectorAll("source").forEach(function (s) { s.remove(); });
    img.src = img.src.replace(/\.webp/, ".jpg");
  }, true);

  window.T = T;
  window.VAUREL_ASSET = asset;
  window.VAUREL_LANGUAGE = { lang: data.lang, dir: data.dir || "ltr", languages: LANGS, urlFor: urlFor };

  // First visit: follow the device language. After that, follow the visitor's choice.
  // Only English pages switch, so a link to a translated page always opens as sent.
  if (data.lang === "en" && !document.documentElement.hasAttribute("data-no-language-switch")) {
    var saved = store();
    var wanted = saved;
    if (!wanted) {
      var langs = navigator.languages || [navigator.language || "en"];
      wanted = String(langs[0] || "en").slice(0, 2).toLowerCase();
      if (CODES.indexOf(wanted) === -1) wanted = "en";
      store(wanted);
    }
    if (wanted !== "en" && CODES.indexOf(wanted) !== -1 && !/[?&]lang=en\b/.test(location.search)) {
      location.replace(urlFor(wanted));
      return;
    }
  }

  // The Language menu, in the footer
  function addMenu() {
    document.querySelectorAll(".footer-bottom").forEach(function (bar) {
      if (bar.querySelector(".language-select")) return;
      var wrap = document.createElement("label");
      wrap.className = "language-select";
      var text = document.createElement("span");
      text.className = "currency-select-label";
      text.textContent = T("Language");
      var select = document.createElement("select");
      select.setAttribute("aria-label", T("Language"));
      LANGS.forEach(function (l) {
        var o = document.createElement("option");
        o.value = l.code;
        o.textContent = l.name;
        o.lang = l.code;
        if (l.code === data.lang) o.selected = true;
        select.appendChild(o);
      });
      select.addEventListener("change", function () {
        store(select.value);
        location.href = urlFor(select.value);
      });
      wrap.appendChild(text);
      wrap.appendChild(select);
      bar.insertBefore(wrap, bar.children[1] || null);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addMenu);
  else addMenu();
})();
