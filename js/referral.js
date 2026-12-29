/* ==========================================================================
   Vaurel — "Give $75, Get $75" referral links
   A friend's link looks like ...?ref=MAYA-7Q2K on any page. The code is
   remembered in this browser for 60 days and filled in at checkout.
   ========================================================================== */
(function () {
  "use strict";

  var KEY = "vaurel-referral";
  var DAYS = 60;
  var endpoint = (window.VAUREL_SERVER || "").replace(/\/+$/, "");

  function tidy(code) {
    var m = String(code || "").toUpperCase().replace(/\s+/g, "").match(/^([A-Z]{2,10})-?([A-Z0-9]{4})$/);
    return m ? m[1] + "-" + m[2] : null;
  }
  function read() {
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if (saved && tidy(saved.code) && Date.now() - saved.at < DAYS * 864e5) return saved;
    } catch (e) {}
    return null;
  }
  function write(code) {
    try { localStorage.setItem(KEY, JSON.stringify({ code: code, at: Date.now() })); } catch (e) {}
  }
  function forget() {
    try { localStorage.removeItem(KEY); } catch (e) {}
  }

  window.VAUREL_REFERRAL = {
    tidy: tidy,
    get: function () { var s = read(); return s ? s.code : null; },
    clear: forget,
  };

  var params = new URLSearchParams(location.search);
  if (!params.has("ref")) return;
  var code = tidy(params.get("ref"));
  params.delete("ref");
  if (history.replaceState) {
    var rest = params.toString();
    history.replaceState(null, "", location.pathname + (rest ? "?" + rest : "") + location.hash);
  }
  if (!code) return;
  write(code);
  window.VAUREL_REFERRAL_ARRIVED = true; // the welcome pop-up then stays away

  function banner(text) {
    var bar = document.createElement("div");
    bar.className = "referral-banner";
    bar.setAttribute("role", "status");
    bar.innerHTML = '<p></p><button type="button" aria-label="' + T("Close") + '">&times;</button>';
    // "$75" follows the visitor's currency
    var p = bar.querySelector("p");
    text.split("$75").forEach(function (part, i) {
      if (i) {
        var amount = document.createElement("span");
        amount.textContent = "$75";
        if (window.VAUREL_PRICE) window.VAUREL_PRICE.set(amount, 75);
        p.appendChild(amount);
      }
      p.appendChild(document.createTextNode(part));
    });
    bar.querySelector("button").addEventListener("click", function () { bar.remove(); });
    document.body.appendChild(bar);
  }

  var text = " " + T("$75 off your first Vaurel watch is saved, and will be applied at checkout with code {code}.", { code: code });
  if (!endpoint) {
    banner(T("You’ve been referred!") + text);
    return;
  }
  fetch(endpoint + "/referral?code=" + encodeURIComponent(code))
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d.valid) banner(T("{name} has sent you $75 off.", { name: d.firstName }) + text);
      else forget();
    })
    .catch(function () { banner(T("You’ve been referred!") + text); });
})();
