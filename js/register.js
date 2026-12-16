/* ==========================================================================
   Vaurel — watch registration (register.html)
   Tapping the NFC warranty card opens register.html?s=<serial>&c=<code>.
   The page checks the serial is genuine and fills in the registration form.

   REGISTER_ENDPOINT: the address of the Vaurel registration server
   (registration-server/ in this repository), e.g.
   "https://vaurel-registration.<your-name>.workers.dev". While it is empty,
   the check explains that online checks are coming soon, and the form opens
   the visitor's email app with their registration details.
   ========================================================================== */
(function () {
  "use strict";

  var REGISTER_ENDPOINT = "";
  var REGISTER_EMAIL = "vaurelwatches@gmail.com";
  var endpoint = (window.VAUREL_REGISTER_ENDPOINT || REGISTER_ENDPOINT).replace(/\/+$/, "");

  var VALID_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var MODELS = { MEG: 1, MMB: 1, MOB: 1, MSI: 1, MEB: 1, WBI: 1, WRP: 1, WMB: 1, WEG: 1, WEB: 1 };

  function tidySerial(v) {
    var m = String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "").match(/^VRL([MW][A-Z]{2})(\d{5})$/);
    return m && MODELS[m[1]] ? "VRL-" + m[1] + "-" + m[2] : null;
  }
  function tidyCode(v) {
    var c = String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    return c.length === 8 ? c.slice(0, 4) + "-" + c.slice(4) : null;
  }

  var checkForm = document.getElementById("verify-form");
  var checkInput = document.getElementById("verify-serial");
  var result = document.getElementById("verify-result");
  var regForm = document.getElementById("register-form");
  var regMessage = document.getElementById("register-message");
  if (!checkForm || !regForm) return;

  function show(el, state, title, text) {
    el.hidden = false;
    el.className = "verify-result is-" + state;
    el.innerHTML = "";
    var h = document.createElement("p");
    h.className = "verify-title";
    h.textContent = title;
    el.appendChild(h);
    if (text) {
      var p = document.createElement("p");
      p.textContent = text;
      el.appendChild(p);
    }
  }

  function setRegMessage(text, isError) {
    regMessage.textContent = text;
    regMessage.classList.toggle("is-error", !!isError);
  }

  function check(serial) {
    if (!serial) {
      show(result, "error", "Please check the serial number", "Vaurel serial numbers look like VRL-MEG-00123. You’ll find yours on your warranty card.");
      return;
    }
    checkInput.value = serial;
    if (!endpoint) {
      show(result, "pending", serial, "Online authenticity checks are coming soon. Register your watch below and we’ll confirm it by email.");
      return;
    }
    show(result, "pending", "Checking " + serial + "…");
    fetch(endpoint + "/verify?serial=" + encodeURIComponent(serial))
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d.status === "genuine") {
          var text = d.model.name + " · Serial " + d.serial + ". ";
          text += d.registered
            ? "This watch was registered on " + d.registeredOn + ". If it is yours and you didn’t register it, please email " + REGISTER_EMAIL + "."
            : "This watch hasn’t been registered yet. Register it below.";
          show(result, d.registered ? "registered" : "genuine", "Genuine Vaurel", text);
        } else if (d.status === "unknown") {
          show(result, "error", "We can’t find this serial number", "Please check it against your warranty card. If it’s correct, email " + REGISTER_EMAIL + " and we’ll look into it.");
        } else {
          show(result, "error", "Please check the serial number", d.error || "");
        }
      })
      .catch(function () {
        show(result, "error", "We couldn’t check right now", "Please try again in a moment, or email " + REGISTER_EMAIL + ".");
      });
  }

  checkForm.addEventListener("submit", function (e) {
    e.preventDefault();
    check(tidySerial(checkInput.value));
  });

  // Coming from the NFC card: check straight away and fill in the form
  var params = new URLSearchParams(location.search);
  var fromCard = tidySerial(params.get("s") || params.get("serial"));
  var cardCode = tidyCode(params.get("c") || params.get("code"));
  if (fromCard) {
    regForm.serial.value = fromCard;
    if (cardCode) regForm.code.value = cardCode;
    // Keep the private code out of the address bar, history and screenshots
    if (history.replaceState) history.replaceState(null, "", location.pathname + location.hash);
    check(fromCard);
  }

  regForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = regForm;
    var data = {
      serial: tidySerial(f.serial.value),
      code: tidyCode(f.code.value),
      name: f.name.value.trim(),
      email: f.email.value.trim(),
      purchaseDate: f.purchaseDate.value,
      orderNumber: f.orderNumber.value.trim(),
      country: f.country.value.trim(),
    };
    var problem =
      !data.serial ? ["serial", "Please enter the serial number from your warranty card, e.g. VRL-MEG-00123."] :
      !data.code ? ["code", "Please enter the 8-character registration code from your warranty card."] :
      !data.name ? ["name", "Please enter your name."] :
      !VALID_EMAIL.test(data.email) ? ["email", "Please enter a valid email address."] :
      !data.country ? ["country", "Please enter your country."] : null;
    if (problem) {
      setRegMessage(problem[1], true);
      f[problem[0]].focus();
      return;
    }
    f.serial.value = data.serial;
    f.code.value = data.code;

    if (!endpoint) {
      var body = [
        "Please register my Vaurel watch.",
        "",
        "Serial number: " + data.serial,
        "Registration code: " + data.code,
        "Name: " + data.name,
        "Email: " + data.email,
        "Date of purchase: " + (data.purchaseDate || "-"),
        "Order number: " + (data.orderNumber || "-"),
        "Country: " + data.country,
      ].join("\n");
      window.location.href = "mailto:" + REGISTER_EMAIL +
        "?subject=" + encodeURIComponent("Watch registration " + data.serial) +
        "&body=" + encodeURIComponent(body);
      setRegMessage("Your email app should open with your registration. Just press send, and we’ll confirm within 3 business days.");
      return;
    }

    var button = f.querySelector('button[type="submit"]');
    button.disabled = true;
    setRegMessage("Registering…");
    fetch(endpoint + "/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        if (res.ok && res.d.ok) {
          f.classList.add("is-done");
          setRegMessage("Thank you, " + data.name.split(" ")[0] + ". Your " + res.d.model.name + " (" + res.d.serial + ") is registered. Keep your warranty card somewhere safe.");
          show(result, "registered", "Genuine Vaurel", res.d.model.name + " · Serial " + res.d.serial + ". Registered to you today.");
        } else {
          button.disabled = false;
          setRegMessage(res.d.error || "Something went wrong. Please try again.", true);
        }
      })
      .catch(function () {
        button.disabled = false;
        setRegMessage("We couldn’t reach the registration service. Please try again, or email " + REGISTER_EMAIL + ".", true);
      });
  });
})();
