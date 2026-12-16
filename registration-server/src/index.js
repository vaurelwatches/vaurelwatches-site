/* ==========================================================================
   Vaurel watch registration server (Cloudflare Worker + KV)
   GET  /verify?serial=VRL-MEG-00123     Is this a genuine Vaurel serial? Registered yet?
   POST /register                        Register a watch for its 2-year warranty.

   Data lives in the KV namespace bound as REGISTRY:
     serial:<SERIAL>  {"model":"MEG","code":"K7Q2XM9A"}   issued serials (uploaded by Vaurel)
     reg:<SERIAL>     {"name":...,"email":...,...}         registrations
   ========================================================================== */
import { normaliseSerial, normaliseCode, modelFor } from "./watches.js";

const DEFAULT_ORIGINS = "https://vaurelwatches.github.io";
const RATE_LIMIT = 30;                 // requests per visitor...
const RATE_WINDOW_MS = 10 * 60 * 1000; // ...per 10 minutes
const hits = new Map();

function allowedOrigin(request, env) {
  const origin = request.headers.get("Origin") || "";
  const list = (env.ALLOWED_ORIGINS || DEFAULT_ORIGINS).split(",").map((s) => s.trim()).filter(Boolean);
  return list.includes(origin) ? origin : null;
}

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(status, data, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...(origin ? corsHeaders(origin) : {}) },
  });
}

function rateLimited(ip, now = Date.now()) {
  const recent = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > RATE_LIMIT;
}

// Constant-time comparison for registration codes
function sameCode(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const text = (v, max) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

async function verify(url, env, origin) {
  const serial = normaliseSerial(url.searchParams.get("serial"));
  if (!serial) return json(400, { status: "invalid", error: "That doesn’t look like a Vaurel serial number. It looks like VRL-MEG-00123." }, origin);
  const issued = await env.REGISTRY.get("serial:" + serial, "json");
  if (!issued) return json(200, { status: "unknown", serial }, origin);
  const reg = await env.REGISTRY.get("reg:" + serial, "json");
  return json(200, {
    status: "genuine",
    serial,
    model: modelFor(serial),
    registered: !!reg,
    registeredOn: reg ? reg.registeredAt.slice(0, 10) : null,
  }, origin);
}

async function register(request, env, origin) {
  let body;
  try {
    const raw = await request.text();
    if (raw.length > 4000) return json(413, { error: "That request is too large." }, origin);
    body = JSON.parse(raw);
  } catch {
    return json(400, { error: "Invalid request." }, origin);
  }
  const serial = normaliseSerial(body.serial);
  const code = normaliseCode(body.code);
  const name = text(body.name, 120);
  const email = text(body.email, 200);
  const purchaseDate = text(body.purchaseDate, 10);
  const orderNumber = text(body.orderNumber, 60);
  const country = text(body.country, 80);
  if (!serial) return json(400, { error: "Please enter the serial number from your warranty card, e.g. VRL-MEG-00123." }, origin);
  if (!code) return json(400, { error: "Please enter the 8-character registration code from your warranty card." }, origin);
  if (!name) return json(400, { error: "Please enter your name." }, origin);
  if (!EMAIL_RE.test(email)) return json(400, { error: "Please enter a valid email address." }, origin);
  if (purchaseDate && !DATE_RE.test(purchaseDate)) return json(400, { error: "Please enter a valid date of purchase." }, origin);

  const issued = await env.REGISTRY.get("serial:" + serial, "json");
  if (!issued || !sameCode(issued.code, code)) {
    return json(404, { error: "We couldn’t match that serial number and registration code. Please check your warranty card, or email vaurelwatches@gmail.com." }, origin);
  }
  if (await env.REGISTRY.get("reg:" + serial)) {
    return json(409, { error: "This watch is already registered. If this is your watch and you didn’t register it, please email vaurelwatches@gmail.com and we’ll help." }, origin);
  }
  const record = { serial, model: modelFor(serial).id, name, email, purchaseDate, orderNumber, country, registeredAt: new Date().toISOString() };
  await env.REGISTRY.put("reg:" + serial, JSON.stringify(record));
  return json(200, { ok: true, serial, model: modelFor(serial) }, origin);
}

export async function handleRequest(request, env) {
  const origin = allowedOrigin(request, env);
  if (request.method === "OPTIONS") {
    return origin ? new Response(null, { status: 204, headers: corsHeaders(origin) }) : new Response(null, { status: 403 });
  }
  if (!origin) return json(403, { error: "Registration only works on the Vaurel website." }, null);
  if (rateLimited(request.headers.get("CF-Connecting-IP") || "unknown")) {
    return json(429, { error: "Too many attempts. Please wait a few minutes and try again." }, origin);
  }
  const url = new URL(request.url);
  try {
    if (request.method === "GET" && url.pathname === "/verify") return await verify(url, env, origin);
    if (request.method === "POST" && url.pathname === "/register") return await register(request, env, origin);
    return json(404, { error: "Not found." }, origin);
  } catch (err) {
    console.error("Registration error:", err && err.message);
    return json(500, { error: "Something went wrong. Please try again, or email vaurelwatches@gmail.com." }, origin);
  }
}

export default {
  fetch(request, env) {
    return handleRequest(request, env);
  },
};
