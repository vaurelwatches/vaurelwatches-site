/* ==========================================================================
   Vaurel serial numbers
   Format: VRL-<collection><colour>-<5 digits>, e.g. VRL-MEG-00123
     collection: M = men's, W = women's
     colour: EG Emerald Green, MB Midnight Blue, OB Obsidian Black,
             SI Silver Ivory, EB Espresso Brown, BI Blush Ivory, RP Rose Pink
   Registration codes: 8 characters (letters and digits), shown as K7Q2-XM9A.
   ========================================================================== */

export const MODEL_CODES = {
  MEG: { id: "mens-emerald-green", name: "Men’s Emerald Green" },
  MMB: { id: "mens-midnight-blue", name: "Men’s Midnight Blue" },
  MOB: { id: "mens-obsidian-black", name: "Men’s Obsidian Black" },
  MSI: { id: "mens-silver-ivory", name: "Men’s Silver Ivory" },
  MEB: { id: "mens-espresso-brown", name: "Men’s Espresso Brown" },
  WBI: { id: "womens-blush-ivory", name: "Women’s Blush Ivory" },
  WRP: { id: "womens-rose-pink", name: "Women’s Rose Pink" },
  WMB: { id: "womens-midnight-blue", name: "Women’s Midnight Blue" },
  WEG: { id: "womens-emerald-green", name: "Women’s Emerald Green" },
  WEB: { id: "womens-espresso-brown", name: "Women’s Espresso Brown" },
};

const SERIAL_RE = /^VRL-(MEG|MMB|MOB|MSI|MEB|WBI|WRP|WMB|WEG|WEB)-(\d{5})$/;

// Accepts "vrl meg 00123", "VRL-MEG-00123" etc. Returns the tidy serial or null.
export function normaliseSerial(input) {
  if (typeof input !== "string") return null;
  const compact = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const m = compact.match(/^VRL([MW][A-Z]{2})(\d{5})$/);
  if (!m) return null;
  const serial = `VRL-${m[1]}-${m[2]}`;
  return SERIAL_RE.test(serial) ? serial : null;
}

export function modelFor(serial) {
  return MODEL_CODES[serial.split("-")[1]];
}

// Codes avoid look-alike characters (0/O, 1/I/L)
export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function normaliseCode(input) {
  if (typeof input !== "string") return null;
  const compact = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return /^[A-Z0-9]{8}$/.test(compact) ? compact : null;
}

// Referral codes: first name + 4 characters, e.g. MAYA-7Q2K
export function referralPrefix(name) {
  const first = String(name || "").trim().split(/\s+/)[0] || "";
  const letters = first.normalize("NFD").replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 10);
  return letters.length >= 2 ? letters : "VAUREL";
}

export function normaliseReferral(input) {
  if (typeof input !== "string") return null;
  const m = input.toUpperCase().replace(/\s+/g, "").match(/^([A-Z]{2,10})-?([A-Z0-9]{4})$/);
  return m ? m[1] + "-" + m[2] : null;
}

export function randomChars(n) {
  const limit = 256 - (256 % CODE_ALPHABET.length);
  let out = "";
  while (out.length < n) {
    const [b] = crypto.getRandomValues(new Uint8Array(1));
    if (b < limit) out += CODE_ALPHABET[b % CODE_ALPHABET.length];
  }
  return out;
}
