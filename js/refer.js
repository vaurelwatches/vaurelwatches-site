/* ==========================================================================
   Vaurel — Refer a Friend page (refer.html)
   Owners enter their warranty card details to get their referral code.
   While VAUREL_SERVER (bottom of js/products.js) is empty, the form emails
   the request to Vaurel, and the code is sent back by email.
   ========================================================================== */
(function () {
  "use strict";

  var EMAIL = "vaurelwatches@gmail.com";
  var endpoint = (window.VAUREL_SERVER || "").replace(/\/+$/, "");
  var form = document.getElementById("refer-form");
  var message = document.getElementById("refer-message");
  var result = document.getElementById("refer-result");
  if (!form) return;

  var VALID_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var SITE = new URL("collection.html", location.href).href;

  function say(text, isError) {
    message.textContent = text;
    message.classList.toggle("is-error", !!isError);
  }

  function showCode(code, existing) {
    var link = SITE + "?ref=" + encodeURIComponent(code);
    form.hidden = true;
    result.hidden = false;
    result.querySelector("[data-code]").textContent = code;
    result.querySelector("[data-link]").textContent = link;
    result.querySelector("[data-existing]").hidden = !existing;
    var shareText = T("I love my Vaurel watch. Here’s $75 off your first one: {link} (I get store credit if you buy one.)", { link: link });
    result.querySelector("[data-copy]").addEventListener("click", function (e) {
      var btn = e.currentTarget;
      var done = function () { btn.textContent = T("Copied"); setTimeout(function () { btn.textContent = T("Copy Link"); }, 2000); };
      if (navigator.clipboard) navigator.clipboard.writeText(link).then(done, function () {});
    });
    var share = result.querySelector("[data-share]");
    if (navigator.share) {
      share.hidden = false;
      share.addEventListener("click", function () {
        navigator.share({ title: T("$75 off your first Vaurel"), text: shareText }).catch(function () {});
      });
    }
    result.querySelector("[data-email-share]").href =
      "mailto:?subject=" + encodeURIComponent(T("$75 off your first Vaurel watch")) + "&body=" + encodeURIComponent(shareText);
    result.focus();
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var data = {
      name: form.name.value.trim(),
      email: form.email.value.trim(),
      serial: form.serial.value.trim().toUpperCase(),
      code: form.code.value.trim().toUpperCase(),
    };
    var problem =
      !data.name ? ["name", T("Please enter your name.")] :
      !VALID_EMAIL.test(data.email) ? ["email", T("Please enter a valid email address.")] :
      !/^VRL-?[MW][A-Z]{2}-?\d{5}$/.test(data.serial.replace(/\s+/g, "")) ? ["serial", T("Please enter the serial number from your warranty card, e.g. VRL-MEG-00123.")] :
      data.code.replace(/[^A-Z0-9]/g, "").length !== 8 ? ["code", T("Please enter the 8-character registration code from your warranty card.")] : null;
    if (problem) {
      say(problem[1], true);
      form[problem[0]].focus();
      return;
    }

    if (!endpoint) {
      var body = [
        "Please send me my Vaurel referral code.",
        "",
        "Name: " + data.name,
        "Email: " + data.email,
        "Serial number: " + data.serial,
        "Registration code: " + data.code,
      ].join("\n");
      window.location.href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Referral code request " + data.serial) +
        "&body=" + encodeURIComponent(body);
      say(T("Your email app should open with your request. Just press send, and we’ll email your code within 3 business days."));
      return;
    }

    var button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    say(T("Checking your warranty card…"));
    fetch(endpoint + "/referral-code", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        button.disabled = false;
        if (res.ok && res.d.ok) { say(""); showCode(res.d.referralCode, res.d.existing); }
        else say(res.d.error || T("Something went wrong. Please try again."), true);
      })
      .catch(function () {
        button.disabled = false;
        say(T("We couldn’t reach our server. Please try again, or email {email}.", { email: EMAIL }), true);
      });
  });
})();
