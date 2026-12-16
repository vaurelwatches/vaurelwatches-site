// Runs the payments server with the real Stripe SDK against a simulated Stripe API
// (no account, no network, no money) and checks what would be sent to Stripe.
import Stripe from "stripe";
import { readFileSync } from "node:fs";
import { handleRequest, buildOrder } from "../src/index.js";
import { WATCHES, SHIPPING_COUNTRIES } from "../src/catalog.js";

let failures = 0;
const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) failures++; };
const ORIGIN = "https://vaurelwatches.github.io";
const env = { STRIPE_SECRET_KEY: "sk_test_fake", ALLOWED_ORIGINS: ORIGIN, SITE_URL: "https://vaurelwatches.github.io/vaurelwatches-site/" };

let sent = null;
const stripeFor = (status = 200) => () => new Stripe("sk_test_fake", {
  maxNetworkRetries: 0,
  httpClient: Stripe.createFetchHttpClient(async (url, init) => {
    sent = { url: String(url), headers: new Headers(init.headers), form: new URLSearchParams(init.body) };
    if (status !== 200) return new Response(JSON.stringify({ error: { type: "invalid_request_error", message: "nope" } }), { status, headers: { "content-type": "application/json" } });
    return new Response(JSON.stringify({ id: "cs_test_123", object: "checkout.session", url: "https://checkout.stripe.com/c/pay/cs_test_123" }), { status: 200, headers: { "content-type": "application/json" } });
  }),
});
const post = (body, origin = ORIGIN) => new Request("https://pay.example/", { method: "POST", headers: { "Content-Type": "application/json", Origin: origin }, body: JSON.stringify(body) });

// The server's price list matches the website's
const site = readFileSync(new URL("../../js/products.js", import.meta.url), "utf8");
const siteItems = [...site.matchAll(/id: "([a-z-]+)",\s*name: "([^"]+)",\s*collection: "(men|women)",\s*type: "[^"]+",\s*price: (\d+)/g)];
ok(siteItems.length === Object.keys(WATCHES).length && siteItems.every(([, id, name, col, price]) => WATCHES[id] && WATCHES[id].name === name && WATCHES[id].collection === col && WATCHES[id].price === Number(price)),
  "server price list matches js/products.js (all " + siteItems.length + " watches)");
ok(!SHIPPING_COUNTRIES.includes("RU") && !SHIPPING_COUNTRIES.includes("BY") && SHIPPING_COUNTRIES.includes("US") && SHIPPING_COUNTRIES.includes("FR"), "shipping countries set (RU and BY excluded)");

// 1. A gift order with two watches
let res = await handleRequest(post({ items: [{ id: "womens-rose-pink", qty: 1 }, { id: "mens-obsidian-black", qty: 2 }], gift: { isGift: true, wrap: true, hidePrice: true, note: "Happy anniversary" }, notes: "Leave with concierge" }), env, stripeFor());
let data = await res.json();
ok(res.status === 200 && data.url === "https://checkout.stripe.com/c/pay/cs_test_123", "returns the Stripe checkout address");
ok(new URL(sent.url).pathname === "/v1/checkout/sessions", "creates a Checkout Session: " + sent.url);
ok(sent.headers.get("authorization") === "Bearer sk_test_fake", "secret key sent only by the server");
const f = sent.form;
ok(f.get("mode") === "payment", "full payment upfront");
ok(f.get("line_items[0][price_data][unit_amount]") === "139500" && f.get("line_items[0][price_data][currency]") === "usd", "price taken from the server's list: $1,395.00");
ok(f.get("line_items[0][price_data][product_data][name]") === "Vaurel Women’s Rose Pink" && f.get("line_items[1][quantity]") === "2", "watch names and quantities correct");
ok(f.get("line_items[0][price_data][product_data][images][0]") === "https://vaurelwatches.github.io/vaurelwatches-site/images/watches/womens-rose-pink/front.jpg", "watch photo shown on the Stripe page");
ok(f.get("shipping_options[0][shipping_rate_data][fixed_amount][amount]") === "0" && f.get("shipping_options[0][shipping_rate_data][display_name]") === "Free worldwide shipping", "free worldwide shipping");
ok(f.get("shipping_address_collection[allowed_countries][0]") && f.get("phone_number_collection[enabled]") === "true", "collects shipping address and phone");
ok(f.get("metadata[gift]") === "yes" && f.get("metadata[gift_wrap]") === "yes (complimentary)" && f.get("metadata[hide_price]") === "yes" && f.get("metadata[gift_note]") === "Happy anniversary", "gift options attached to the order");
ok(f.get("payment_intent_data[metadata][gift_note]") === "Happy anniversary", "gift options also on the payment");
ok(f.get("metadata[notes]") === "Leave with concierge", "customer notes attached");
ok((f.get("success_url") || "").endsWith("order-confirmed.html?session_id={CHECKOUT_SESSION_ID}") && (f.get("cancel_url") || "").endsWith("checkout.html"), "return pages set");
ok((f.get("custom_text[submit][message]") || "").includes("cancel any time before it ships"), "cancellation promise shown on the payment page");

// 2. Prices from the browser are ignored
res = await handleRequest(post({ items: [{ id: "mens-silver-ivory", qty: 1, price: 1 }] }), env, stripeFor());
ok(res.status === 200 && sent.form.get("line_items[0][price_data][unit_amount]") === "139500", "a fake price from the browser is ignored");
ok(sent.form.get("metadata[gift]") === "no" && sent.form.get("metadata[gift_note]") === "-", "regular order is not marked as a gift");

// 3. Bad orders are refused
for (const [label, body] of [["empty bag", { items: [] }], ["unknown watch", { items: [{ id: "fake", qty: 1 }] }], ["zero quantity", { items: [{ id: "mens-silver-ivory", qty: 0 }] }],
  ["too many of one", { items: [{ id: "mens-silver-ivory", qty: 4 }] }], ["too many in total", { items: Object.keys(WATCHES).slice(0, 4).map((id) => ({ id, qty: 2 })) }], ["fractional", { items: [{ id: "mens-silver-ivory", qty: 1.5 }] }]]) {
  ok(buildOrder(body).error, "refuses " + label);
}
ok(buildOrder({ items: [{ id: "mens-silver-ivory", qty: 1 }], gift: { isGift: true, note: "x".repeat(400) } }).gift.note.length === 250, "gift note capped at 250 characters");
res = await handleRequest(post({ items: [{ id: "fake", qty: 1 }] }), env, stripeFor());
ok(res.status === 400 && (await res.json()).error.includes("couldn’t find"), "bad order gets a clear message");

// 4. Only the Vaurel website can start a payment
res = await handleRequest(post({ items: [{ id: "mens-silver-ivory", qty: 1 }] }, "https://evil.example"), env, stripeFor());
ok(res.status === 403, "other websites refused (403)");
res = await handleRequest(new Request("https://pay.example/", { method: "OPTIONS", headers: { Origin: ORIGIN } }), env);
ok(res.status === 204, "browser pre-check allowed for the website");

// 5. Stripe failure: friendly message
res = await handleRequest(post({ items: [{ id: "mens-silver-ivory", qty: 1 }] }), env, stripeFor(400));
ok(res.status === 502 && (await res.json()).error.includes("secure payment"), "Stripe error gives a friendly message");

console.log(failures ? `\n${failures} FAILED` : "\nall payment server tests passed");
process.exit(failures ? 1 : 0);
