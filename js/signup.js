/* ==========================================================================
   Vaurel — launch news sign-up
   Handles every form marked data-signup (Home page and footer).

   KIT_FORM_ID: the number of your Kit (kit.com) sign-up form, e.g. "7654321".
   Sign-ups then go straight into your Kit list, and Kit emails each new
   subscriber a link to confirm (README: "Launch list with Kit").

   SIGNUP_ENDPOINT (instead of Kit): the address of another sign-up service's
   form, e.g. Formspree ("https://formspree.io/f/xxxxxx"), that accepts a JSON
   post with an "email" field.

   While both are empty, the form opens the visitor's email app with a
   ready-made sign-up request to SIGNUP_EMAIL.
   ========================================================================== */
(function () {
  "use strict";

  var KIT_FORM_ID = "";
  var SIGNUP_ENDPOINT = "";
  var SIGNUP_EMAIL = "vaurelwatches@gmail.com";
  var VALID = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var kitForm = String(window.VAUREL_KIT_FORM_ID || KIT_FORM_ID).trim();
  var endpoint = window.VAUREL_SIGNUP_ENDPOINT || SIGNUP_ENDPOINT;
  if (kitForm) document.documentElement.classList.add("kit-on");   // shows the Kit line in the Privacy Policy

  // Kit's form address takes the email as a normal form post and answers in JSON
  function sendToKit(email) {
    var body = new URLSearchParams();
    body.set("email_address", email);
    return fetch("https://app.kit.com/forms/" + encodeURIComponent(kitForm) + "/subscriptions", {
      method: "POST",
      headers: { Accept: "application/json" },
      body: body,
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok || (data.status && data.status !== "success")) throw new Error("status " + res.status);
        return data;
      });
    });
  }
  function sendToEndpoint(email) {
    return fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ email: email, source: location.pathname.split("/").pop() || "index.html" }),
    }).then(function (res) { if (!res.ok) throw new Error("status " + res.status); });
  }

  function setMessage(form, text, isError) {
    var el = form.querySelector(".signup-message");
    el.textContent = text;
    el.classList.toggle("is-error", !!isError);
  }

  // Remember that this visitor has signed up (the welcome pop-up then never shows)
  function remember() {
    try { localStorage.setItem("vaurel-signed-up", "1"); } catch (e) {}
    window.dispatchEvent(new Event("vaurel:signed-up"));
  }

  function done(form) {
    remember();
    form.classList.add("is-done");
    setMessage(form, kitForm
      ? T("Thank you. Please check your inbox and confirm your email to join the list.")
      : T("Thank you. You’re on the list for Vaurel launch news."));
  }

  document.querySelectorAll("[data-signup]").forEach(function (form) {
    var input = form.querySelector('input[type="email"]');
    var button = form.querySelector("button");

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var email = input.value.trim();
      if (!VALID.test(email)) {
        setMessage(form, T("Please enter a valid email address."), true);
        input.focus();
        return;
      }

      if (!kitForm && !endpoint) {
        // No sign-up service yet: send the request by email instead
        var subject = "Launch news sign-up";
        var body = "Please add me to the Vaurel launch news list.\n\nEmail: " + email;
        window.location.href = "mailto:" + SIGNUP_EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
        setMessage(form, T("Your email app has opened with your sign-up. Press Send to join the list."));
        remember();
        return;
      }

      button.disabled = true;
      setMessage(form, T("Signing you up…"));
      (kitForm ? sendToKit(email) : sendToEndpoint(email)).then(function () {
        done(form);
        input.value = "";
      }).catch(function () {
        setMessage(form, T("Sorry, that didn’t work. Please try again, or email {email}.", { email: SIGNUP_EMAIL }), true);
      }).then(function () {
        button.disabled = false;
      });
    });
  });
})();
