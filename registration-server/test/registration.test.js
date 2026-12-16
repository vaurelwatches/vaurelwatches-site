// Run with: npm test   (uses a pretend KV store; touches nothing real)
import assert from "node:assert/strict";
import { handleRequest } from "../src/index.js";
import { normaliseSerial, normaliseCode } from "../src/watches.js";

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
