/* ==========================================================================
   Vaurel payments server (Cloudflare Worker)
   The website sends the bag here; this server builds the order from its own
   price list (never trusting prices from the browser), creates a Stripe
   Checkout session and returns its address. The customer pays on Stripe's
   secure page; Stripe emails the receipt.
   The Stripe secret key lives only here, as the secret STRIPE_SECRET_KEY.
   ========================================================================== */
import Stripe from "stripe";
import { WATCHES, SHIPPING_COUNTRIES } from "./catalog.js";

const DEFAULT_SITE = "https://vaurelwatches.github.io/vaurelwatches-site/";
const MAX_QTY_PER_WATCH = 3;
const MAX_WATCHES = 6;
const MAX_NOTE = 250;
const MAX_NOTES = 500;

function siteUrl(env) {
  const url = env.SITE_URL || DEFAULT_SITE;
  return url.endsWith("/") ? url : url + "/";
}

function allowedOrigin(request, env) {
  const origin = request.headers.get("Origin") || "";
  const list = (env.ALLOWED_ORIGINS || new URL(DEFAULT_SITE).origin).split(",").map((s) => s.trim()).filter(Boolean);
  return list.includes(origin) ? origin : null;
}

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(status, data, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...(origin ? corsHeaders(origin) : {}) },
  });
}

const label = (w) => (w.collection === "women" ? "Women’s " : "Men’s ") + w.name;
const clean = (s, max) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "");

// Turn the bag from the browser into Stripe line items, using only our own prices
export function buildOrder(body) {
  if (!body || !Array.isArray(body.items) || body.items.length === 0) return { error: "Your bag is empty." };
  const qty = new Map();
  for (const item of body.items) {
    const w = item && WATCHES[item.id];
    const n = item && Number(item.qty);
    if (!w || !Number.isInteger(n) || n < 1 || n > MAX_QTY_PER_WATCH) return { error: "Your bag has an item we couldn’t find. Please refresh the page and try again." };
    qty.set(item.id, (qty.get(item.id) || 0) + n);
  }
  let total = 0;
  for (const n of qty.values()) total += n;
  if (total > MAX_WATCHES) return { error: `Please pre-order at most ${MAX_WATCHES} watches at a time.` };
  for (const [id, n] of qty) if (n > MAX_QTY_PER_WATCH) return { error: `Please pre-order at most ${MAX_QTY_PER_WATCH} of the same watch.` };

  const gift = body.gift || {};
  const isGift = gift.isGift === true;
  return {
    items: [...qty].map(([id, n]) => ({ id, qty: n, watch: WATCHES[id] })),
    gift: {
      isGift,
      wrap: isGift && gift.wrap === true,
      hidePrice: isGift && gift.hidePrice === true,
      note: isGift ? clean(gift.note, MAX_NOTE) : "",
    },
    notes: clean(body.notes, MAX_NOTES),
  };
}

export function sessionParams(order, env) {
  const site = siteUrl(env);
  const metadata = {
    gift: order.gift.isGift ? "yes" : "no",
    gift_wrap: order.gift.wrap ? "yes (complimentary)" : "no",
    hide_price: order.gift.hidePrice ? "yes" : "no",
    gift_note: order.gift.note || "-",
    notes: order.notes || "-",
    watches: order.items.map((i) => `${label(i.watch)} x ${i.qty}`).join(", ").slice(0, 500),
  };
  return {
    mode: "payment",
    line_items: order.items.map((i) => ({
      quantity: i.qty,
      price_data: {
        currency: "usd",
        unit_amount: Math.round(i.watch.price * 100),
        product_data: {
          name: "Vaurel " + label(i.watch),
          description: "Automatic watch · Pre-order",
          images: [site + "images/watches/" + i.id + "/front.jpg"],
        },
      },
    })),
    shipping_address_collection: { allowed_countries: SHIPPING_COUNTRIES },
    shipping_options: [{
      shipping_rate_data: {
        type: "fixed_amount",
        fixed_amount: { amount: 0, currency: "usd" },
        display_name: "Free worldwide shipping",
      },
    }],
    phone_number_collection: { enabled: true },
    customer_creation: "always",
    metadata,
    payment_intent_data: { description: "Vaurel pre-order", metadata },
    custom_text: {
      submit: {
        message: "Your watch is reserved once payment is complete. We’ll email your estimated ship date and keep you updated, and you can cancel any time before it ships for a full refund. Import duties outside the US, if any, are paid on delivery.",
      },
    },
    success_url: site + "order-confirmed.html?session_id={CHECKOUT_SESSION_ID}",
    cancel_url: site + "checkout.html",
  };
}

export async function handleRequest(request, env, makeStripe = (e) => new Stripe(e.STRIPE_SECRET_KEY, { httpClient: Stripe.createFetchHttpClient() })) {
  const origin = allowedOrigin(request, env);
  if (request.method === "OPTIONS") {
    return origin ? new Response(null, { status: 204, headers: corsHeaders(origin) }) : new Response(null, { status: 403 });
  }
  if (request.method !== "POST") return json(405, { error: "Method not allowed" }, origin);
  if (!origin) return json(403, { error: "Payments only work on the Vaurel website." }, null);

  let body;
  try {
    const text = await request.text();
    if (text.length > 8000) return json(413, { error: "That order is too large." }, origin);
    body = JSON.parse(text);
  } catch {
    return json(400, { error: "Invalid request." }, origin);
  }
  const order = buildOrder(body);
  if (order.error) return json(400, { error: order.error }, origin);

  try {
    const stripe = makeStripe(env);
    const session = await stripe.checkout.sessions.create(sessionParams(order, env));
    return json(200, { url: session.url }, origin);
  } catch (err) {
    console.error("Stripe error:", err && err.type, err && err.message);
    return json(502, { error: "We couldn’t start the secure payment just now. Please try again in a moment, or email vaurelwatches@gmail.com." }, origin);
  }
}

export default {
  fetch(request, env) {
    return handleRequest(request, env);
  },
};
