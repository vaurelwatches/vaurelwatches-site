// Creates serial numbers and registration codes for Vaurel warranty cards.
//
//   node tools/make-serials.mjs MEG:100 WRP:50 [--start 1] [--site https://vaurelwatches.github.io/vaurelwatches-site/]
//
// Each MODEL:COUNT makes COUNT cards for that watch (model codes are listed in src/watches.js).
// --start sets the first number for every model (use the next unused number for a new batch).
// Writes two PRIVATE files to tools/output/ (never commit them; they contain the codes):
//   cards-<date>.csv       for your card supplier: serial, watch, registration code, NFC link
//   kv-serials-<date>.json upload to Cloudflare: npx wrangler kv bulk put --binding REGISTRY <file>
import { webcrypto as crypto } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { MODEL_CODES, CODE_ALPHABET } from "../src/watches.js";

const args = process.argv.slice(2);
let start = 1;
let site = "https://vaurelwatches.github.io/vaurelwatches-site/";
const batches = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--start") start = Number(args[++i]);
  else if (args[i] === "--site") site = args[++i];
  else {
    const [model, count] = args[i].toUpperCase().split(":");
    if (!MODEL_CODES[model] || !(Number(count) > 0)) {
      console.error(`Unknown "${args[i]}". Use MODEL:COUNT with one of: ${Object.keys(MODEL_CODES).join(", ")}`);
      process.exit(1);
    }
    batches.push([model, Number(count)]);
  }
}
if (!batches.length || !Number.isInteger(start) || start < 1) {
  console.error("Example: node tools/make-serials.mjs MEG:100 WRP:50 --start 1");
  process.exit(1);
}
if (!site.endsWith("/")) site += "/";

// Uniformly random 8-character code (rejection sampling, no look-alike characters)
function newCode() {
  let out = "";
  const limit = 256 - (256 % CODE_ALPHABET.length);
  while (out.length < 8) {
    const [b] = crypto.getRandomValues(new Uint8Array(1));
    if (b < limit) out += CODE_ALPHABET[b % CODE_ALPHABET.length];
  }
  return out;
}

const rows = [["serial", "watch", "registration_code", "nfc_link"]];
const kv = [];
for (const [model, count] of batches) {
  for (let n = start; n < start + count; n++) {
    if (n > 99999) { console.error("Serial numbers go up to 99999."); process.exit(1); }
    const serial = `VRL-${model}-${String(n).padStart(5, "0")}`;
    const code = newCode();
    const link = `${site}register.html?s=${serial}&c=${code}`;
    rows.push([serial, MODEL_CODES[model].name.replace("’", "'"), code.slice(0, 4) + "-" + code.slice(4), link]);
    kv.push({ key: "serial:" + serial, value: JSON.stringify({ model, code }) });
  }
}

const dir = new URL("./output/", import.meta.url);
mkdirSync(dir, { recursive: true });
const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
const csv = new URL(`cards-${stamp}.csv`, dir);
const json = new URL(`kv-serials-${stamp}.json`, dir);
writeFileSync(csv, rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\n") + "\n");
writeFileSync(json, JSON.stringify(kv, null, 1));
console.log(`Made ${kv.length} cards.`);
console.log(`For your card supplier: ${csv.pathname}`);
console.log(`Upload to Cloudflare:   ${json.pathname}`);
console.log(`Longest NFC link: ${Math.max(...rows.slice(1).map((r) => r[3].length))} characters.`);
