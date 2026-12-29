/* ==========================================================================
   Vaurel — FAQ page (faq.html)
   - Search box: shows only the questions that match, and opens them.
   - Adds the questions and answers for Google (FAQ structured data),
     read from the page itself, so it always matches what visitors see.
   To add a question, copy a <details> block in faq.html. Nothing to change here.
   ========================================================================== */
(function () {
  "use strict";
  var input = document.querySelector("[data-faq-search]");
  var status = document.querySelector("[data-faq-status]");
  var items = Array.prototype.slice.call(document.querySelectorAll(".faq details"));
  var groups = Array.prototype.slice.call(document.querySelectorAll(".faq-group"));
  var topics = document.querySelector(".faq-topics");

  function norm(s) {
    return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, "");
  }

  if (input) {
    input.addEventListener("input", function () {
      var words = norm(input.value).split(/\s+/).filter(Boolean);
      var shown = 0;
      items.forEach(function (d) {
        var text = norm(d.textContent);
        var match = words.every(function (w) { return text.indexOf(w) !== -1; });
        d.hidden = !match;
        if (words.length) d.open = match;
        else d.open = false;
        if (match) shown++;
      });
      groups.forEach(function (g) { g.hidden = !g.querySelector("details:not([hidden])"); });
      if (topics) topics.hidden = words.length > 0;
      status.textContent = !words.length ? "" :
        shown === 1 ? T("1 question matches \u201c{q}\u201d.", { q: input.value.trim() }) :
        shown ? T("{n} questions match \u201c{q}\u201d.", { n: shown, q: input.value.trim() }) :
        T("No questions match \u201c{q}\u201d. Try another word, or contact us.", { q: input.value.trim() });
    });
  }

  // Opening a question from a link such as faq.html#q-water
  function openFromHash() {
    var el = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el && el.tagName === "DETAILS") el.open = true;
  }
  openFromHash();
  window.addEventListener("hashchange", openFromHash);

  // FAQ structured data for search engines
  try {
    var data = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: items.map(function (d) {
        var answer = Array.prototype.map.call(d.querySelectorAll("p, table"), function (el) {
          return el.tagName === "TABLE"
            ? Array.prototype.map.call(el.querySelectorAll("tr"), function (tr) {
                return Array.prototype.map.call(tr.children, function (c) { return c.textContent.trim(); }).filter(Boolean).join(": ");
              }).filter(Boolean).join("; ") + "."
            : el.textContent.trim();
        }).join(" ");
        return { "@type": "Question", name: d.querySelector("summary").textContent.trim(),
                 acceptedAnswer: { "@type": "Answer", text: answer } };
      })
    };
    var s = document.createElement("script");
    s.type = "application/ld+json";
    s.textContent = JSON.stringify(data);
    document.head.appendChild(s);
  } catch (e) { /* not essential */ }
})();
