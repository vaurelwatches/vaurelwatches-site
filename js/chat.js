/* ==========================================================================
   Vaurel — Concierge chat (AI assistant)
   Shows a chat button on every page once CHAT_ENDPOINT is set to the address
   of the chat server (see chat-server/README.md). While it is empty, nothing
   appears on the site.
   ========================================================================== */
(function () {
  "use strict";

  var CHAT_ENDPOINT = ""; // e.g. "https://vaurel-chat.<your-account>.workers.dev"
  var endpoint = window.VAUREL_CHAT_ENDPOINT || CHAT_ENDPOINT;
  if (!endpoint || !window.fetch || !window.ReadableStream) return;

  var STORAGE_KEY = "vaurel-chat";
  var MAX_KEEP = 20;
  var GREETING = "Welcome to Vaurel. I’m the Vaurel Concierge, an AI assistant. How can I help you today?";
  var SUGGESTIONS = ["Which watch suits me?", "Shipping & duties", "Warranty", "Returns & exchanges"];

  var history = load();
  var busy = false;

  function load() {
    try {
      var data = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
      return Array.isArray(data) ? data : [];
    } catch (e) { return []; }
  }
  function save() {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(-MAX_KEEP))); } catch (e) { /* private mode */ }
  }

  /* ---------- Build the launcher and panel ---------- */
  var ICON_CHAT = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 5.5h16v10H9l-4 3.5v-3.5H4z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  var ICON_CLOSE = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="1.3" fill="none"/></svg>';
  var ICON_SEND = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  var launcher = document.createElement("button");
  launcher.type = "button";
  launcher.className = "chat-launcher";
  launcher.setAttribute("aria-label", "Chat with the Vaurel Concierge");
  launcher.setAttribute("aria-expanded", "false");
  launcher.innerHTML = ICON_CHAT;

  var panel = document.createElement("section");
  panel.className = "chat-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Vaurel Concierge chat");
  panel.hidden = true;
  panel.innerHTML =
    '<header class="chat-header">' +
      "<div><p class=\"chat-title\">Vaurel Concierge</p><p class=\"chat-subtitle\">AI assistant &middot; replies instantly</p></div>" +
      '<button type="button" class="chat-close" aria-label="Close chat">' + ICON_CLOSE + "</button>" +
    "</header>" +
    '<div class="chat-messages" aria-live="polite"></div>' +
    '<div class="chat-suggestions"></div>' +
    '<form class="chat-form">' +
      '<label class="visually-hidden" for="chat-input">Your message</label>' +
      '<textarea id="chat-input" class="chat-input" rows="1" maxlength="2000" placeholder="Ask about our watches…"></textarea>' +
      '<button type="submit" class="chat-send" aria-label="Send message">' + ICON_SEND + "</button>" +
    "</form>" +
    '<p class="chat-note">AI assistant: answers may be imperfect. For orders and returns, email <a href="mailto:vaurelwatches@gmail.com">vaurelwatches@gmail.com</a>. See our <a href="privacy.html">Privacy Policy</a>.</p>';

  document.body.appendChild(launcher);
  document.body.appendChild(panel);

  var list = panel.querySelector(".chat-messages");
  var suggestions = panel.querySelector(".chat-suggestions");
  var form = panel.querySelector(".chat-form");
  var input = panel.querySelector(".chat-input");
  var sendBtn = panel.querySelector(".chat-send");

  /* ---------- Messages ---------- */
  // Turn watch pages, site pages and the email address into links, without using innerHTML
  var LINK_RE = /(product\.html\?id=[a-z-]+|\b(?:men|women|collection|about|contact|warranty|returns|privacy|terms|checkout)\.html\b|vaurelwatches@gmail\.com)/g;

  var PAGE_NAMES = { "men.html": "Shop Men", "women.html": "Shop Women", "collection.html": "Full Collection", "about.html": "About",
    "contact.html": "Contact", "warranty.html": "Warranty & Shipping", "returns.html": "Returns & Exchanges",
    "privacy.html": "Privacy Policy", "terms.html": "Terms & Conditions", "checkout.html": "Checkout" };

  // Friendly link text: the watch's name for watch pages, the page title for site pages
  function linkLabel(target) {
    var m = target.match(/^product\.html\?id=([a-z-]+)$/);
    if (m) {
      var p = (window.VAUREL_PRODUCTS || []).filter(function (x) { return x.id === m[1]; })[0];
      if (p) return (p.collection === "women" ? "Women\u2019s " : "Men\u2019s ") + p.name;
    }
    return PAGE_NAMES[target] || target;
  }

  function fillText(el, text) {
    el.textContent = "";
    var parts = text.split(LINK_RE);
    parts.forEach(function (part, i) {
      if (!part) return;
      if (i % 2 === 1) {
        var a = document.createElement("a");
        var isEmail = part.indexOf("@") > -1;
        a.textContent = isEmail ? part : linkLabel(part);
        a.href = isEmail ? "mailto:" + part : part;
        el.appendChild(a);
      } else {
        el.appendChild(document.createTextNode(part));
      }
    });
  }

  function addBubble(role, text) {
    var bubble = document.createElement("div");
    bubble.className = "chat-bubble chat-bubble--" + role;
    fillText(bubble, text);
    list.appendChild(bubble);
    list.scrollTop = list.scrollHeight;
    return bubble;
  }

  function renderAll() {
    list.textContent = "";
    addBubble("assistant", GREETING);
    history.forEach(function (m) { addBubble(m.role, m.content); });
    suggestions.hidden = history.length > 0;
  }

  SUGGESTIONS.forEach(function (s) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "chat-chip";
    b.textContent = s;
    b.addEventListener("click", function () { send(s); });
    suggestions.appendChild(b);
  });

  /* ---------- Sending ---------- */
  function setBusy(state) {
    busy = state;
    sendBtn.disabled = state;
    input.disabled = state;
    if (!state) input.focus();
  }

  function send(text) {
    text = (text || "").trim();
    if (!text || busy) return;
    suggestions.hidden = true;
    history.push({ role: "user", content: text.slice(0, 2000) });
    save();
    addBubble("user", text);
    input.value = "";
    autosize();

    var bubble = addBubble("assistant", "");
    bubble.classList.add("is-typing");
    setBusy(true);
    var reply = "";

    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history.slice(-MAX_KEEP) }),
    }).then(function (res) {
      if (!res.ok) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          throw new Error(data.error || "The concierge is unavailable right now.");
        });
      }
      var reader = res.body.getReader();
      var decoder = new TextDecoder();
      function pump() {
        return reader.read().then(function (chunk) {
          if (chunk.done) return;
          reply += decoder.decode(chunk.value, { stream: true });
          bubble.classList.remove("is-typing");
          bubble.textContent = reply;
          list.scrollTop = list.scrollHeight;
          return pump();
        });
      }
      return pump();
    }).then(function () {
      reply = reply.trim() || "Sorry, I couldn’t answer that. Please email vaurelwatches@gmail.com.";
      history.push({ role: "assistant", content: reply });
      save();
      bubble.classList.remove("is-typing");
      fillText(bubble, reply);
    }).catch(function (err) {
      // Not saved to the conversation, so the visitor can simply try again
      history.pop();
      save();
      bubble.classList.remove("is-typing");
      bubble.classList.add("chat-bubble--error");
      // A dropped connection gives a technical browser message; show a friendly one instead
      var message = err && err.name !== "TypeError" && err.message ? err.message : "The concierge is unavailable right now.";
      fillText(bubble, message + " You can also email vaurelwatches@gmail.com.");
    }).then(function () {
      setBusy(false);
      list.scrollTop = list.scrollHeight;
    });
  }

  form.addEventListener("submit", function (e) { e.preventDefault(); send(input.value); });
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input.value); }
  });

  function autosize() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 120) + "px";
  }
  input.addEventListener("input", autosize);

  /* ---------- Open and close ---------- */
  function open() {
    panel.hidden = false;
    launcher.setAttribute("aria-expanded", "true");
    document.body.classList.add("chat-open");
    if (!list.childNodes.length) renderAll();
    list.scrollTop = list.scrollHeight;
    input.focus();
  }
  function close() {
    panel.hidden = true;
    launcher.setAttribute("aria-expanded", "false");
    document.body.classList.remove("chat-open");
    launcher.focus();
  }
  launcher.addEventListener("click", function () { if (panel.hidden) open(); else close(); });
  panel.querySelector(".chat-close").addEventListener("click", close);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !panel.hidden) close();
  });
})();
