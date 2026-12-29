/* ==========================================================================
   Vaurel — watch registration (register.html)
   Tapping the NFC warranty card opens register.html?s=<serial>&c=<code>.
   The page checks the serial is genuine and fills in the registration form.

   The server address is set once, as VAUREL_SERVER at the bottom of
   js/products.js. While it is empty, the check explains that online checks
   are coming soon, and the form opens the visitor's email app with their
   registration details.
   ========================================================================== */
(function () {
  "use strict";

  var REGISTER_EMAIL = "vaurelwatches@gmail.com";
  var endpoint = (window.VAUREL_REGISTER_ENDPOINT || window.VAUREL_SERVER || "").replace(/\/+$/, "");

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
      show(result, "error", T("Please check the serial number"), T("Vaurel serial numbers look like VRL-MEG-00123. You’ll find yours on your warranty card."));
      return;
    }
    checkInput.value = serial;
    if (!endpoint) {
      show(result, "pending", serial, T("Online authenticity checks are coming soon. Register your watch below and we’ll confirm it by email."));
      return;
    }
    show(result, "pending", T("Checking {serial}…", { serial: serial }));
    fetch(endpoint + "/verify?serial=" + encodeURIComponent(serial))
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d.status === "genuine") {
          var text = T("{model} · Serial {serial}. ", { model: d.model.name, serial: d.serial });
          text += d.registered
            ? T("This watch was registered on {date}. If it is yours and you didn’t register it, please email {email}.", { date: d.registeredOn, email: REGISTER_EMAIL })
            : T("This watch hasn’t been registered yet. Register it below.");
          show(result, d.registered ? "registered" : "genuine", T("Genuine Vaurel"), text);
        } else if (d.status === "unknown") {
          show(result, "error", T("We can’t find this serial number"), T("Please check it against your warranty card. If it’s correct, email {email} and we’ll look into it.", { email: REGISTER_EMAIL }));
        } else {
          show(result, "error", T("Please check the serial number"), d.error || "");
        }
      })
      .catch(function () {
        show(result, "error", T("We couldn’t check right now"), T("Please try again in a moment, or email {email}.", { email: REGISTER_EMAIL }));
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
      !data.serial ? ["serial", T("Please enter the serial number from your warranty card, e.g. VRL-MEG-00123.")] :
      !data.code ? ["code", T("Please enter the 8-character registration code from your warranty card.")] :
      !data.name ? ["name", T("Please enter your name.")] :
      !VALID_EMAIL.test(data.email) ? ["email", T("Please enter a valid email address.")] :
      !data.country ? ["country", T("Please enter your country.")] : null;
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
      setRegMessage(T("Your email app should open with your registration. Just press send, and we’ll confirm within 3 business days."));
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
          setRegMessage(T("Thank you, {name}. Your {model} ({serial}) is registered. Keep your warranty card somewhere safe.", { name: data.name.split(" ")[0], model: res.d.model.name, serial: res.d.serial }));
          show(result, "registered", T("Genuine Vaurel"), T("{model} · Serial {serial}. Registered to you today.", { model: res.d.model.name, serial: res.d.serial }));
        } else {
          button.disabled = false;
          setRegMessage(res.d.error || T("Something went wrong. Please try again."), true);
        }
      })
      .catch(function () {
        button.disabled = false;
        setRegMessage(T("We couldn’t reach the registration service. Please try again, or email {email}.", { email: REGISTER_EMAIL }), true);
      });
  });
})();
