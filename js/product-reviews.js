/* ==========================================================================
   Vaurel — reviews on the watch page (product.html)
   Shows the approved reviews from js/reviews.js and the "Write a Review" form.

   REVIEW_ENDPOINT: the address of the Vaurel registration server
   (registration-server/), the same one as in js/register.js. While it is
   empty, sending a review opens the visitor's email app with their review,
   addressed to REVIEW_EMAIL.
   ========================================================================== */
(function () {
  "use strict";

  var REVIEW_ENDPOINT = "";
  var REVIEW_EMAIL = "vaurelwatches@gmail.com";
  var SHOW_FIRST = 5;
  var endpoint = (window.VAUREL_REVIEW_ENDPOINT || REVIEW_ENDPOINT).replace(/\/+$/, "");

  var section = document.getElementById("reviews");
  var tools = window.VAUREL_REVIEW_TOOLS;
  if (!section || !tools) return;
  var id = new URLSearchParams(location.search).get("id");
  var product = (window.VAUREL_PRODUCTS || []).filter(function (p) { return p.id === id; })[0];
  if (!product) return;
  section.hidden = false;

  var VALID_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var fullName = (product.collection === "women" ? "Women\u2019s " : "Men\u2019s ") + product.name;

  function esc(text) {
    return String(text == null ? "" : text).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function niceDate(iso) {
    var d = new Date(iso + "T12:00:00");
    return isNaN(d) ? "" : d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  }

  /* ---------- Summary and list ---------- */
  var s = tools.summary(product.id);
  var summaryEl = document.getElementById("reviews-summary");
  var listEl = document.getElementById("review-list");
  document.getElementById("reviews-title").textContent = s.count ? "Reviews (" + s.count + ")" : "Reviews";

  if (!s.count) {
    summaryEl.innerHTML =
      '<div class="reviews-empty">' +
        tools.stars(0, 22, "No ratings yet") +
        "<p><strong>No reviews yet</strong></p>" +
        "<p>Be the first to share your experience with the " + esc(product.name) + ".</p>" +
      "</div>";
  } else {
    var bars = [5, 4, 3, 2, 1].map(function (n) {
      var c = s.reviews.filter(function (r) { return Math.round(r.rating) === n; }).length;
      var pct = Math.round((c / s.count) * 100);
      return '<li><span>' + n + ' star</span><span class="bar" aria-hidden="true"><span style="width:' + pct + '%"></span></span><span>' + c + "</span></li>";
    }).join("");
    var verifiedCount = s.reviews.filter(function (r) { return r.verified; }).length;
    summaryEl.innerHTML =
      '<p class="reviews-average">' + s.average.toFixed(1) + "</p>" +
      tools.stars(s.average, 22, "Rated " + s.average + " out of 5") +
      '<p class="reviews-based">Based on ' + s.count + (s.count === 1 ? " review" : " reviews") +
        (verifiedCount ? " · " + verifiedCount + " from verified owners" : "") + "</p>" +
      '<ul class="reviews-bars" aria-label="Ratings breakdown">' + bars + "</ul>";

    // Verified owners first, then newest first
    var sorted = s.reviews.slice().sort(function (a, b) {
      if (!!b.verified !== !!a.verified) return b.verified ? 1 : -1;
      return String(b.date).localeCompare(String(a.date));
    });
    listEl.innerHTML = sorted.map(function (r, i) {
      return (
        '<article class="review"' + (i >= SHOW_FIRST ? " hidden" : "") + ">" +
          '<div class="review-top">' + tools.stars(r.rating, 15, r.rating + " out of 5 stars") +
            (r.verified ? '<span class="verified-badge">Verified Owner</span>' : "") + "</div>" +
          "<h3>" + esc(r.title) + "</h3>" +
          "<p>" + esc(r.text) + "</p>" +
          '<p class="review-meta">' + esc(r.name) + (r.country ? " · " + esc(r.country) : "") + (r.date ? " · " + niceDate(r.date) : "") + "</p>" +
          (r.reply ? '<div class="review-reply"><p class="review-reply-title">Reply from Vaurel</p><p>' + esc(r.reply) + "</p></div>" : "") +
        "</article>"
      );
    }).join("");
    if (sorted.length > SHOW_FIRST) {
      var more = document.createElement("button");
      more.type = "button";
      more.className = "btn review-more";
      more.textContent = "Show all " + sorted.length + " reviews";
      more.addEventListener("click", function () {
        listEl.querySelectorAll(".review[hidden]").forEach(function (el) { el.hidden = false; });
        more.remove();
      });
      listEl.appendChild(more);
    }
    addSearchData(s);
  }

  // Lets Google show the star rating in search results (only real, published reviews)
  function addSearchData(s) {
    var data = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: "Vaurel " + fullName,
      brand: { "@type": "Brand", name: "Vaurel" },
      image: new URL("images/watches/" + product.id + "/" + product.angles[0] + ".jpg", location.href).href,
      description: product.description || "",
      offers: { "@type": "Offer", price: String(product.price), priceCurrency: "USD", availability: "https://schema.org/PreOrder", url: location.href },
      aggregateRating: { "@type": "AggregateRating", ratingValue: String(s.average), reviewCount: String(s.count), bestRating: "5", worstRating: "1" },
      review: s.reviews.slice(0, 10).map(function (r) {
        return {
          "@type": "Review",
          name: r.title,
          reviewBody: r.text,
          datePublished: r.date,
          author: { "@type": "Person", name: r.name },
          reviewRating: { "@type": "Rating", ratingValue: String(r.rating), bestRating: "5", worstRating: "1" },
        };
      }),
    };
    var tag = document.createElement("script");
    tag.type = "application/ld+json";
    tag.textContent = JSON.stringify(data);
    document.head.appendChild(tag);
  }

  /* ---------- Write a review ---------- */
  var form = document.getElementById("review-form");
  var toggle = document.getElementById("review-toggle");
  var message = document.getElementById("review-message");
  var counter = form.querySelector("[data-review-count]");

  function openForm(focus) {
    form.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    toggle.hidden = true;
    if (focus) form.querySelector('input[name="rating"]').focus();
  }
  toggle.addEventListener("click", function () { openForm(true); });
  // "Be the first to write a review" link under the watch name
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a.rating-line--empty');
    if (a) setTimeout(function () { openForm(false); }, 0);
  });
  if (location.hash === "#write-review") openForm(false);

  form.text.addEventListener("input", function () { counter.textContent = form.text.value.length; });

  function say(text, isError) {
    message.textContent = text;
    message.classList.toggle("is-error", !!isError);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var picked = form.querySelector('input[name="rating"]:checked');
    var serial = form.serial.value.trim().toUpperCase();
    var code = form.code.value.trim().toUpperCase();
    var data = {
      watch: product.id,
      rating: picked ? Number(picked.value) : 0,
      title: form.title.value.trim(),
      text: form.text.value.trim(),
      name: form.name.value.trim(),
      email: form.email.value.trim(),
      country: form.country.value.trim(),
      serial: serial,
      code: code,
    };
    var problem =
      !data.rating ? ["rating", "Please choose a star rating."] :
      !data.title ? ["title", "Please add a headline."] :
      data.text.length < 20 ? ["text", "Please write a little more about your watch (at least 20 characters)."] :
      !data.name ? ["name", "Please enter your name."] :
      !VALID_EMAIL.test(data.email) ? ["email", "Please enter a valid email address."] :
      (serial && !code) || (code && !serial) ? [serial ? "code" : "serial", "For the Verified Owner badge, please enter both the serial number and the registration code, or leave both empty."] :
      !form.honest.checked ? ["honest", "Please confirm that this review is your honest experience."] : null;
    if (problem) {
      say(problem[1], true);
      var field = problem[0] === "rating" ? form.querySelector('input[name="rating"]') : form[problem[0]];
      field.focus();
      return;
    }

    if (!endpoint) {
      var body = [
        "New review for the " + fullName + " (" + product.id + ")",
        "",
        "Rating: " + data.rating + " out of 5",
        "Headline: " + data.title,
        "",
        data.text,
        "",
        "Name: " + data.name,
        "Email: " + data.email,
        "Country: " + (data.country || "-"),
        "Serial number: " + (data.serial || "-"),
        "Registration code: " + (data.code || "-"),
        "",
        "I confirm this review is my honest experience.",
      ].join("\n");
      window.location.href = "mailto:" + REVIEW_EMAIL +
        "?subject=" + encodeURIComponent("Review: " + fullName + " (" + data.rating + " stars)") +
        "&body=" + encodeURIComponent(body);
      say("Your email app should open with your review. Just press send. Thank you for sharing your experience.");
      return;
    }

    var button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    say("Sending…");
    fetch(endpoint + "/review", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        if (res.ok && res.d.ok) {
          form.classList.add("is-done");
          say("Thank you, " + data.name.split(" ")[0] + ". We’ll read your review and publish it within 3 business days." +
            (res.d.verified ? " Your Verified Owner badge is confirmed." : ""));
        } else {
          button.disabled = false;
          say(res.d.error || "Something went wrong. Please try again.", true);
        }
      })
      .catch(function () {
        button.disabled = false;
        say("We couldn’t send your review. Please try again, or email it to " + REVIEW_EMAIL + ".", true);
      });
  });
})();
