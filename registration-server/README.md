# Vaurel registration server

A small Cloudflare Worker that powers `register.html` on the website:

- **Check authenticity**: anyone can enter a serial number and see whether it is a genuine Vaurel and whether it has been registered (never who registered it).
- **Reviews**: collects customer reviews for you to approve, and checks the Verified Owner badge.
- **Register**: the owner registers the watch with the serial number **and** the secret registration code from the warranty card. Each watch can be registered only once.

Basic NFC chips (NTAG213/215/216) can be copied, so the chip alone does not prove a watch is genuine. The protection comes from three things together: every serial is on Vaurel's list, registering needs the secret code, and each serial registers only once (a copied card shows "already registered").

Cloudflare's free plan covers this comfortably (100,000 requests a day).

## 1. Make serial numbers and codes for a batch of cards

Serial format: `VRL-<collection><colour>-<number>`, e.g. `VRL-MEG-00123`.

| Code | Watch | Code | Watch |
| ---- | ----- | ---- | ----- |
| MEG | Men's Emerald Green | WBI | Women's Blush Ivory |
| MMB | Men's Midnight Blue | WRP | Women's Rose Pink |
| MOB | Men's Obsidian Black | WMB | Women's Midnight Blue |
| MSI | Men's Silver Ivory | WEG | Women's Emerald Green |
| MEB | Men's Espresso Brown | WEB | Women's Espresso Brown |

Install [Node.js](https://nodejs.org) (version 18 or newer), then in this folder run, for example:

```
node tools/make-serials.mjs MEG:100 WRP:50 --start 1
```

That makes 100 Men's Emerald Green and 50 Women's Rose Pink cards, numbered from 00001. For the next batch, use `--start` with the next unused number. Two files appear in `tools/output/`:

- `cards-….csv` — **send this to your card supplier.** For each card: the serial and registration code to print, and the NFC link to write to the chip (about 90 characters, which fits every NTAG213/215/216 chip).
- `kv-serials-….json` — upload this to Cloudflare (step 3) so the server knows the serials.

**Keep both files private.** They contain the secret codes. `tools/output/` is never uploaded to GitHub. Keep a backup copy somewhere safe, such as a password manager or private drive.

Ask the supplier to **lock** each chip after writing it (make it read-only), so nobody can rewrite the link.

## 2. Create the Cloudflare server (once)

1. Create a free account at [dash.cloudflare.com](https://dash.cloudflare.com).
2. In this folder, run `npx wrangler@4 login` and allow access in the browser window.
3. Run `npx wrangler@4 kv namespace create REGISTRY`. Copy the `id` it prints into `wrangler.toml`, in place of `PASTE_KV_NAMESPACE_ID_HERE`.
4. Run `npm run deploy`. It prints the server's address, e.g. `https://vaurel-registration.your-name.workers.dev`.
5. On the website, paste that address into `REGISTER_ENDPOINT` at the top of `js/register.js`, and raise the `?v=` number on every page (see the main README).

If you later use your own domain (e.g. vaurel.com), add it to `ALLOWED_ORIGINS` in `wrangler.toml` and run `npm run deploy` again.

## 3. Upload each batch of serials

```
npx wrangler@4 kv bulk put --binding REGISTRY --remote tools/output/kv-serials-….json
```

Those serials can now be checked and registered on the website.

## Looking up registrations

In the Cloudflare dashboard: **Storage & Databases → KV → REGISTRY**. Each registration is stored under `reg:<serial>` with the owner's name, email, country, date of purchase, order number and registration time. To transfer a watch to a new owner (for example a gift or resale), delete its `reg:<serial>` entry so the new owner can register it.

## Reviews

Reviews sent from the website are saved under `review:<date>-<id>` with `"status": "pending"`. If the reviewer added a serial number and registration code that match the watch, `"verified": true`. Nothing is published automatically: to publish a review, add it to `js/reviews.js` on the website (see the main README).

## Testing

`npm test` runs the server against a pretend store. It needs no Cloudflare account.
