// Run with: npm test   (uses a pretend KV store; touches nothing real)
import assert from "node:assert/strict";
import { handleRequest } from "../src/index.js";
import { normaliseSerial, normaliseCode, referralPrefix, normaliseReferral } from "../src/watches.js";

class MemoryKV {
  constructor() { this.data = new Map(); }
  async get(key, type) {
    const v = this.data.get(key);
    if (v === undefined) return null;
    return type === "json" ? JSON.parse(v) : v;
  }
  async put(key, value) { this.data.set(key, value); }
}

const ORIGIN = "https://vaurelwatches.github.io";
const env = { REGISTRY: new MemoryKV(), ALLOWED_ORIGINS: ORIGIN };
await env.REGISTRY.put("serial:VRL-MEG-00123", JSON.stringify({ model: "MEG", code: "K7Q2XM9A" }));

let ip = 0;
const call = (path, { method = "GET", body, origin = ORIGIN } = {}) =>
  handleRequest(new Request("https://reg.example" + path, {
    method,
    headers: { Origin: origin, "Content-Type": "application/json", "CF-Connecting-IP": "10.0.0." + (ip++ % 250) },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  }), env);

const good = { serial: "vrl meg 00123", code: "k7q2-xm9a", name: "Ada Lovelace", email: "ada@example.com", purchaseDate: "2026-12-01", orderNumber: "", country: "United Kingdom" };
let passed = 0;
const test = async (name, fn) => { await fn(); passed++; console.log("ok -", name); };

await test("serial and code tidy-up", () => {
  assert.equal(normaliseSerial(" vrl-meg-00123 "), "VRL-MEG-00123");
  assert.equal(normaliseSerial("VRL-XYZ-00123"), null);
  assert.equal(normaliseSerial("VRL-MEG-123"), null);
  assert.equal(normaliseCode("k7q2-xm9a"), "K7Q2XM9A");
  assert.equal(normaliseCode("short"), null);
  assert.equal(referralPrefix("  léa marie "), "LEA");
  assert.equal(referralPrefix("李"), "VAUREL");
  assert.equal(normaliseReferral(" maya-7q2k "), "MAYA-7Q2K");
  assert.equal(normaliseReferral("maya7q2k"), "MAYA-7Q2K");
});

await test("verify: bad format", async () => {
  const r = await call("/verify?serial=hello");
  assert.equal(r.status, 400);
  assert.equal((await r.json()).status, "invalid");
});

await test("verify: unknown serial", async () => {
  const r = await call("/verify?serial=VRL-MEG-00999");
  assert.equal((await r.json()).status, "unknown");
});

await test("verify: genuine, not registered", async () => {
  const r = await call("/verify?serial=VRL-MEG-00123");
  const d = await r.json();
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), ORIGIN);
  assert.deepEqual([d.status, d.registered, d.model.name], ["genuine", false, "Men’s Emerald Green"]);
  assert.equal(JSON.stringify(d).includes("K7Q2"), false, "code must never be revealed");
});

await test("register: wrong code refused", async () => {
  const r = await call("/register", { method: "POST", body: { ...good, code: "AAAAAAAA" } });
  assert.equal(r.status, 404);
  assert.equal(env.REGISTRY.data.has("reg:VRL-MEG-00123"), false);
});

await test("register: missing fields", async () => {
  assert.equal((await call("/register", { method: "POST", body: { ...good, name: "" } })).status, 400);
  assert.equal((await call("/register", { method: "POST", body: { ...good, email: "nope" } })).status, 400);
  assert.equal((await call("/register", { method: "POST", body: { ...good, purchaseDate: "1 Dec" } })).status, 400);
  assert.equal((await call("/register", { method: "POST", body: "{not json" })).status, 400);
});

await test("register: success", async () => {
  const r = await call("/register", { method: "POST", body: good });
  const d = await r.json();
  assert.equal(r.status, 200);
  assert.equal(d.ok, true);
  const saved = JSON.parse(env.REGISTRY.data.get("reg:VRL-MEG-00123"));
  assert.equal(saved.email, "ada@example.com");
  assert.equal(saved.model, "mens-emerald-green");
});

await test("register: second time refused", async () => {
  const r = await call("/register", { method: "POST", body: { ...good, email: "copycat@example.com" } });
  assert.equal(r.status, 409);
  assert.equal(JSON.parse(env.REGISTRY.data.get("reg:VRL-MEG-00123")).email, "ada@example.com");
});

await test("verify: genuine and registered, no personal details", async () => {
  const d = await (await call("/verify?serial=VRL-MEG-00123")).json();
  assert.equal(d.registered, true);
  assert.match(d.registeredOn, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(JSON.stringify(d).includes("ada"), false);
});

const goodReview = { watch: "mens-emerald-green", rating: 5, title: "Better in person", text: "The green dial changes colour in the light. Love it.", name: "Ada L.", email: "ada@example.com", country: "UK" };
const reviews = () => [...env.REGISTRY.data.entries()].filter(([k]) => k.startsWith("review:")).map(([, v]) => JSON.parse(v));

await test("review: without warranty card", async () => {
  const r = await call("/review", { method: "POST", body: goodReview });
  const d = await r.json();
  assert.deepEqual([r.status, d.ok, d.verified], [200, true, false]);
  assert.equal(reviews()[0].status, "pending");
});

await test("review: verified owner", async () => {
  const d = await (await call("/review", { method: "POST", body: { ...goodReview, serial: "VRL-MEG-00123", code: "K7Q2XM9A" } })).json();
  assert.equal(d.verified, true);
  assert.equal(reviews().filter((x) => x.verified).length, 1);
});

await test("review: wrong code, or card for another watch, refused", async () => {
  assert.equal((await call("/review", { method: "POST", body: { ...goodReview, serial: "VRL-MEG-00123", code: "AAAAAAAA" } })).status, 400);
  const other = await call("/review", { method: "POST", body: { ...goodReview, watch: "womens-rose-pink", serial: "VRL-MEG-00123", code: "K7Q2XM9A" } });
  assert.equal(other.status, 400);
  assert.match((await other.json()).error, /Men’s Emerald Green/);
  assert.equal(reviews().length, 2);
});

await test("review: missing or bad fields", async () => {
  for (const bad of [{ rating: 0 }, { rating: 6 }, { rating: 4.5 }, { title: "" }, { text: "Too short" }, { name: "" }, { email: "x" }, { watch: "rolex" }]) {
    assert.equal((await call("/review", { method: "POST", body: { ...goodReview, ...bad } })).status, 400, JSON.stringify(bad));
  }
  assert.equal(reviews().length, 2);
});

await test("referral: owner gets a code, same code the second time", async () => {
  const owner = { name: "Maya Kerr", email: "maya@example.com", serial: "VRL-MEG-00123", code: "K7Q2-XM9A" };
  const first = await (await call("/referral-code", { method: "POST", body: owner })).json();
  assert.match(first.referralCode, /^MAYA-[A-Z2-9]{4}$/);
  const again = await (await call("/referral-code", { method: "POST", body: { ...owner, name: "Someone Else" } })).json();
  assert.equal(again.referralCode, first.referralCode);
  assert.equal(again.existing, true);
  const check = await (await call("/referral?code=" + first.referralCode.toLowerCase())).json();
  assert.deepEqual([check.valid, check.firstName], [true, "Maya"]);
  assert.equal(JSON.stringify(check).includes("maya@"), false, "email never revealed");
});

await test("referral: wrong code or missing details refused; unknown code invalid", async () => {
  assert.equal((await call("/referral-code", { method: "POST", body: { name: "X", email: "x@example.com", serial: "VRL-MEG-00123", code: "AAAAAAAA" } })).status, 404);
  assert.equal((await call("/referral-code", { method: "POST", body: { name: "X", email: "x@example.com" } })).status, 400);
  assert.equal((await (await call("/referral?code=NOPE-1234")).json()).valid, false);
  assert.equal((await (await call("/referral?code=<script>")).json()).valid, false);
});

await test("other websites refused", async () => {
  assert.equal((await call("/verify?serial=VRL-MEG-00123", { origin: "https://evil.example" })).status, 403);
  const pre = await handleRequest(new Request("https://reg.example/register", { method: "OPTIONS", headers: { Origin: ORIGIN } }), env);
  assert.equal(pre.status, 204);
});

await test("rate limit", async () => {
  let last;
  for (let i = 0; i < 31; i++) {
    last = await handleRequest(new Request("https://reg.example/verify?serial=VRL-MEG-00123", { headers: { Origin: ORIGIN, "CF-Connecting-IP": "9.9.9.9" } }), env);
  }
  assert.equal(last.status, 429);
});

console.log(`\nAll ${passed} tests passed.`);
