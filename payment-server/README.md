# Vaurel payments — Stripe Checkout

When a customer presses **Continue to Secure Payment** at checkout, the website sends the bag
here. This small server rebuilds the order from its own price list (so prices can't be changed in
the browser), creates a Stripe Checkout session and sends the customer to Stripe's secure payment
page. Stripe collects the customer's name, email, phone, shipping address and card, and emails
them a receipt. After paying, the customer comes back to `order-confirmed.html`.

It runs on Cloudflare Workers. The Stripe secret key is stored only there, never in the
website's code.

| File | What it is |
| --- | --- |
| `src/catalog.js` | **The prices the server charges**, and the countries it ships to. Keep prices the same as `js/products.js` (`npm test` checks this). |
| `src/index.js` | The server: checks the bag, attaches gift options and notes to the order, creates the Stripe Checkout session. |
| `wrangler.toml` | Cloudflare settings: the site address and which websites may start a payment. |
| `test/payments.test.js` | Tests against a simulated Stripe (`npm test`). No account or money needed. |

## What each order includes

- Full payment upfront, in US dollars, with free worldwide shipping.
- Shipping to every country Stripe supports, except Russia and Belarus (US export rules restrict
  luxury goods there).
- Gift options (`gift`, `gift_wrap`, `hide_price`, `gift_note`), the customer's `notes` and a
  list of the watches, saved as **metadata** on the Checkout session and on the payment. Open a
  payment in the Stripe dashboard to see them.
- A note on the payment page: the watch is reserved once paid, the ship date is emailed, and the
  customer can cancel any time before it ships for a full refund.

## Setting it up (one time)

1. **Create a Stripe account** at stripe.com. You can do everything below in **test mode** first,
   which uses pretend cards and no real money.
2. **Stripe settings to turn on:**
   - Settings > Customer emails: turn on emails for **Successful payments**, so customers get a
     receipt automatically.
   - Settings > Notifications (or your profile's email preferences): get an email for each
     **successful payment**, so you know when a pre-order comes in.
   - Settings > Branding: add the Vaurel logo and colours (rose gold `#edbea3`, black `#0a0a0a`)
     so the payment page matches the site.
   - Settings > Public details: support email `vaurelwatches@gmail.com`, and your Terms
     (`terms.html`) and Returns (`returns.html`) page addresses.
3. **Copy your secret key** from Developers > API keys (starts with `sk_test_` in test mode).
4. **Deploy this server to Cloudflare** (free account at dash.cloudflare.com): from this folder run
   `npm install`, then `npm run deploy`. Cloudflare prints the server's address, for example
   `https://vaurel-payments.your-name.workers.dev`.
5. **Add the key:** in Cloudflare open Workers & Pages > `vaurel-payments` > Settings >
   Variables and Secrets, and add a **Secret** named `STRIPE_SECRET_KEY` with your Stripe key.
6. **Connect the website:** put the server's address in `PAYMENT_ENDPOINT` at the top of
   `js/cart.js`, raise the `?v=` number in the HTML files, and publish.
7. **Test it:** pre-order a watch and pay with Stripe's test card `4242 4242 4242 4242` (any future
   date, any CVC). Check the receipt email and the payment in your Stripe dashboard.
8. **Go live:** activate your Stripe account (business and bank details), then replace the secret
   with your live key (starts with `sk_live_`).

## Day to day

- **Refunds and cancellations:** in the Stripe dashboard open the payment and press **Refund**.
- **Changing prices:** change the price in both `js/products.js` and `src/catalog.js`, then run
  `npm test` and `npm run deploy`.
- **Your own domain:** add it to `ALLOWED_ORIGINS` and update `SITE_URL` in `wrangler.toml`,
  then deploy again.
