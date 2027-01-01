# Vaurel — Website

A static website for Vaurel watches, built with plain HTML, CSS and a little JavaScript for the shopping bag (no build step), ready for GitHub Pages.

## Pages

| File              | Page                                          |
| ----------------- | --------------------------------------------- |
| `index.html`      | Home: hero, brand story, featured watches     |
| `men.html`        | Shop Men: the men's collection                |
| `women.html`      | Shop Women: the women's collection            |
| `collection.html` | Full collection: men's and women's together   |
| `about.html`      | About: story, craft, values                   |
| `contact.html`    | Contact: form, email, Instagram                |
| `care.html`       | Watch Care & Service: winding, setting, water, magnets, strap care, cleaning, storage, servicing and repairs |
| `fr/`, `es/`, `ar/` | The French, Spanish and Arabic pages, built by `tools/i18n.py` (see Languages below) |
| `accessibility.html` | Accessibility statement: our WCAG 2.1 AA commitment, what we've done, and how to get help. Linked from every footer |
| `size-guide.html` | Size Guide: both watches drawn at true size (after matching a bank card on screen), on the visitor's wrist size, with fit advice and a print-at-true-size option (`js/size-guide.js`) |
| `compare.html`    | Compare Watches: up to three watches side by side, with "Show only the differences" (`js/compare.js`). Links can choose the watches: `compare.html?ids=mens-espresso-brown,womens-espresso-brown` |
| `founding.html`   | The Founding 50: what founding owners receive, the 50 numbered tiles (reserved ones filled in from `sold` in `js/founding.js`), and how numbering works (`js/founding-page.js`) |
| `tryon.html`      | Try It On: the visitor's camera (or a photo of their wrist) shows a Vaurel on their wrist at true size, with Take a Photo (`js/tryon.js`). Linked from every watch in the collections, every watch page and the Size Guide |
| `faq.html`        | FAQ: 25 questions in 7 topics, with a search box (`js/faq.js`). Linked from every footer, the contact page and each watch page |
| `warranty.html`   | Warranty & Shipping: 2-year warranty terms, free worldwide shipping |
| `returns.html`    | Returns & Exchanges: 14-day returns and exchanges for unworn watches |
| `privacy.html`    | Privacy Policy |
| `terms.html`      | Terms & Conditions |
| `register.html`   | Register Your Watch: authenticity check and warranty registration (opened by the NFC warranty card) |
| `checkout.html`   | Checkout: customer details and order summary  |
| `product.html`    | Watch page: photo gallery, details, Pre-order (e.g. `product.html?id=mens-silver-ivory`) |
| `js/products.js`  | **The list of watches**: names, prices, photos, details |
| `js/shop.js`      | Builds the watch cards and watch pages from the list |
| `js/cart.js`      | Shopping bag (bag icon, slide-out panel, checkout) |
| `js/signup.js`    | Launch news sign-up forms (Home page and every footer) |
| `js/shopify.js`   | **Shopify checkout** settings (switched off until the Shopify store exists) |
| `wishlist.html` / `js/wishlist.js` / `js/wishlist-page.js` | Wishlist: hearts on watches, header heart, My Wishlist page and share links |
| `gift-guide.html` / `js/gift-guide.js` | Gift Guide: For Him, For Her, His & Hers pairs, occasions and a seasonal edit (choose the watches in `js/gift-guide.js`) |
| `finder.html` / `js/finder.js` | Watch Finder: four questions, then the best match and two alternatives |
| `404.html`        | "Page not found" page, shown by GitHub Pages for any missing address. It finds the site's root itself, so it also works on your own domain. |
| `js/recent.js`    | Recently viewed watches: a row on watch pages and thumbnails in the bag |
| `js/welcome.js`   | Welcome pop-up for launch news: once, after about 15 seconds, half a page or leaving; never after signing up; away for 30 days after closing. To test it, add `?welcome=test` to any page address. |
| `js/marquee.js`   | Home page: sizes the first screen to the phone's real visible height (on open and rotation), and the moving banner (always moves; a tap, click, Enter or Space pauses and plays it) |
| `js/zoom.js`      | Photo zoom on watch pages (hover to magnify) and the full-screen gallery (pinch, double-tap, swipe) |
| `js/instagram.js` | Instagram section on the Home page: the photos and the post each one links to |
| `js/currency.js`  | Prices in the visitor's currency (chosen automatically), and the currency menu in the footer |
| `shopify/`        | Ready-to-paste extras for Shopify, such as the referral section of the order confirmation email |
| `js/founding.js`  | **Founding Edition** launch offer: first 50 watches, numbered (update `sold` here) |
| `js/register.js`  | Watch registration page |
| `refer.html` / `js/refer.js` | Refer a Friend page: owners get their referral code |
| `js/referral.js`  | Remembers a friend's referral link and fills it in at checkout |
| `js/reviews.js`   | **Approved customer reviews** (add new ones here) |
| `js/product-reviews.js` | Reviews section and "Write a Review" form on watch pages |
| `registration-server/` | The registration server (Cloudflare Worker). See its README |
| `css/style.css`   | All styling (colours and fonts at the top)    |
| `images/watches/` | Web copies of the watch photos, one folder per watch |
| `photos/originals/` | Original photos, untouched                  |

## Replacing placeholders

**Watches and photos.** All watches are listed in `js/products.js`, and the Home page, Collection, watch pages and bag all update from it. To add or change a watch, edit its entry there (name, price, men/women, details, and which 3 are featured on the Home page). Each watch's photos live in `images/watches/<id>/`, as a large `<angle>.jpg` and a small `<angle>-sm.jpg`. To add more angles, add the photo files and list the angle names in that watch's `angles`, e.g. `["front", "side", "back"]`. Keep untouched originals in `photos/originals/`. **After adding or replacing photos, run `python3 tools/webp.py`**: it makes the lighter `.webp` copies the site shows (about a third smaller). The `.jpg` files stay as a fallback: if a `.webp` copy is missing, the site shows the `.jpg` automatically.

The Home page hero photo is `images/hero.jpg`, with a smaller `images/hero-sm.jpg` for phones.

**Text and contact details.** The brand story is on the Home and About pages. Contact details (email `vaurelwatches@gmail.com` and Instagram) are on the Contact page and in every footer. Pre-orders are emailed to the address set as `ORDER_EMAIL` in `js/cart.js`.

**Colours & fonts.** Edit the variables at the top of `css/style.css`. The accent colour `--gold` is set to rose gold (`#d29d85`), matched to the rose gold-tone watch cases.

**Scrolling banner.** The highlights that scroll along the bottom of the Home hero are two identical lists in `index.html` (search for `marquee`). Edit both lists the same way.

**Watch photo backgrounds.** The front photos on the site are web copies with the studio background replaced by a dark background. The untouched originals are in `photos/originals/`.

## Shopping bag and checkout

Pressing **Pre-order** adds the watch to the visitor's bag (saved in their browser) and opens the bag panel. The bag icon in the header shows the number of items. **Checkout** collects the customer's details, and **Place Pre-order** opens their email app with the full order addressed to you. No payment is taken on the site.

At checkout, ticking **This is a gift** offers complimentary gift wrapping, leaving the price out of the parcel, and a gift note (up to 250 characters) for you to handwrite. Gift orders arrive with **GIFT** in the email subject and a gift section at the top of the order.

To change where orders are sent, edit `ORDER_EMAIL` at the top of `js/cart.js`. To take payments on the site later, the bag can be connected to a service such as Stripe Payment Links or Shopify.

## Making sure visitors see your latest changes

Each page loads `css/style.css?v=65` and `js/...js?v=65`. After changing the CSS or JavaScript files, raise that number in every English `.html` file (e.g. to `?v=66`), then run `python3 tools/i18n.py build` so the translated pages get it too. Browsers then fetch the new files instead of mixing in old saved copies. When you replace watch photos but keep the same file names, also raise `VAUREL_PHOTO_VERSION` at the bottom of `js/products.js`.

## Launch news sign-up

### Launch list with Kit

Sign-ups (Home page, every footer and the welcome pop-up) can go straight into a free [Kit](https://kit.com) list (free up to 10,000 subscribers):

1. In Kit, make a form (Grow → Landing Pages & Forms → Create new → Form), keep its confirmation email on, and publish it.
2. Its number is in the form's address, `app.kit.com/forms/1234567/edit`, or in its embed code (`data-uid` is not it; use the number after `/forms/`).
3. Put that number in `KIT_FORM_ID` at the top of `js/signup.js` and raise the `?v=` number.

Visitors then see "Please check your inbox and confirm your email", and the Privacy Policy names Kit (the line marked `kit-only`). In Kit you can tag subscribers, send launch emails and welcome sequences.

The sign-up forms are handled by `js/signup.js`. While `KIT_FORM_ID` and `SIGNUP_ENDPOINT` at the top of that file are empty, signing up opens the visitor's email app with a ready-made request to vaurelwatches@gmail.com. To collect sign-ups automatically, create a form with a sign-up service that accepts a JSON post with an `email` field (for example Formspree, or a newsletter tool's form endpoint), paste its address into `SIGNUP_ENDPOINT`, and raise the `?v=` number.

## Watch registration and NFC warranty cards

Each warranty card has a serial number (for example `VRL-MEG-00123`), a secret 8-character registration code, and an NFC chip holding a link to `register.html` with both. Tapping the card opens the page, which checks that the watch is genuine and fills in the registration form.

While `VAUREL_SERVER` at the bottom of `js/products.js` is empty, the page says online checks are coming soon, and registering opens the visitor's email app with their details. To switch on automatic checks and registration, set up the server in `registration-server/` (its README explains every step), paste its address into `VAUREL_SERVER`, and raise the `?v=` number. The same setting switches on the review inbox and referral codes.

## Customer reviews

Anyone can write a review on a watch page. Reviewers who add the serial number and registration code from their warranty card get a **Verified Owner** badge, and their reviews are shown first.

Reviews never appear by themselves: they reach you first. While `VAUREL_SERVER` is empty, they arrive as emails. Once the server is set up, reviews are saved in Cloudflare (KV, entries starting `review:`) with the Verified Owner check already done.

To publish a review, add it to the list in `js/reviews.js` (the instructions are at the top of that file) and raise the `?v=` number. Publish every genuine review, good or bad: US law (the FTC) does not allow hiding honest negative reviews. Never add made-up reviews. Star ratings appear on the watch cards, under the watch name, and in Google search results only once a watch has real reviews.

## Shopify checkout (switch on close to launch)

This website keeps its own pages, bag and checkout page. Shopify is used only for the payment step (the Starter plan is enough). Until it's switched on, pre-orders arrive by email as now.

**Setting up Shopify:**
1. Create a Shopify store and choose a plan that includes the **Headless** sales channel.
2. Add each watch as a product. The product **handle** (the end of its address) must match the watch's id in `js/products.js`, such as `mens-emerald-green`. Set its price in US dollars.
3. Install the **Headless** channel (Settings → Apps and sales channels). Create a storefront and copy its **public Storefront API access token**. This token is meant for websites and is safe to publish.
4. Discounts (Discounts → Create discount → Amount off products):
   - **Founding Edition:** code `FOUNDING`, $150 off each eligible watch. The site adds it automatically while the Founding Edition is open (`js/founding.js`). Shopify can't limit the founding price to 2 watches per order or count 50 watches. Keep the 2-per-order rule in mind when checking orders, keep updating `sold`, and turn the code off at 50.
   - **Referral codes:** create each friend's code, e.g. `MAYA-7Q2K`, as a discount code for $75 off, eligible to customers with no previous orders, one use per customer.
   - **Store credit:** issue it as Shopify **gift cards**. Customers enter them on Shopify's checkout.
5. Settings → Markets: turn on local currencies, so customers can pay in their own currency while you are paid in US dollars.
6. Settings → Checkout: add the Vaurel logo and set black and rose gold colours.
7. Settings → Notifications → Order confirmation: paste `shopify/order-confirmation-referral.html` to add the Refer a Friend offer.
8. In `js/shopify.js`, fill in `domain` (e.g. `vaurel.myshopify.com`) and `token`, and raise the `?v=` number.

**When it's on:**
- "Place Pre-order" becomes "Continue to Secure Checkout". The name and address fields leave the Vaurel checkout page, because Shopify asks for them.
- Gift options, the gift note, notes, the referral code and the Founding Edition count arrive with the order, as order notes and attributes.
- The wording about payment switches automatically on the watch pages, bag, checkout, Warranty & Shipping, Terms and Privacy Policy: customers pay in full to reserve, and can cancel before shipping for a full refund.

## Instagram section

The Home page shows 8 photos under "Follow @vaurelofficial". They are listed in `js/instagram.js`. For now they use the watch photos and open your Instagram profile. As you post, swap in your best posts: put the photo in `images/` (square works best), set `image` to it and `link` to the post's address, then raise the `?v=` number. Or send me the post links and I'll do it. Later, this can show your latest posts automatically, through a feed service such as Behold or the Vaurel server.

## Prices in the visitor's currency

Prices are set in US dollars in `js/products.js`. Each visitor sees them in their own currency, chosen in this order:
1. what they picked in the currency menu at the bottom of every page (remembered);
2. where they are, from their device's time zone (for example Paris shows euros, Dubai shows dirhams);
3. their browser language's country.

The conversion uses today's European Central Bank exchange rates, from the free Frankfurter service, saved for 12 hours. Amounts are rounded to clean numbers, such as ≈ €1,290. Gulf currencies (AED, SAR, QAR, BHD, OMR, JOD) are fixed to the dollar.

Because orders are charged in US dollars, other currencies show as approximate ("≈"), with a note under the price. Pre-order emails stay in US dollars and say which currency the customer saw. Once Shopify checkout is switched on, customers can pay in their own currency (Shopify Markets), and you are still paid in US dollars.

## Founding Edition (first 50 watches)

The first 50 watches sold on the website, counted together across all models (every single watch counts as 1), are $150 off: men's $845 instead of $995, women's $795 instead of $945 (up to 2 per order), numbered 01–50 with a numbered certificate and warranty card. The settings are at the top of `js/founding.js`. The founding price shows on the watch cards, watch pages, bag and checkout, with a "38 of 50 left" count on the Home page and shop pages.

**After each founding order you confirm:**
1. Give each founding watch the next number (01, 02, …) and note it in your order sheet, with the watch's serial number.
2. In `js/founding.js`, raise `sold` by the number of founding watches in that order (2 watches = raise it by 2, whatever the models), and raise the `?v=` number. The count on the site must always match real orders: showing fewer left than is true is against US consumer law.
3. Have the number printed on that watch's certificate and warranty card.

When `sold` reaches 50, the site switches to "Founding Edition: Sold Out" by itself. Set `active: false` to remove the offer completely. Pre-order emails for founding watches start with **FOUNDING EDITION**. A referral code on the same order is marked "not applied", because the offers can't be combined.

## Refer a Friend (Give $75, Get $75)

**How it works.** Owners get a personal code such as `MAYA-7Q2K` on `refer.html`, using the serial number and registration code from their warranty card. Their link (`collection.html?ref=MAYA-7Q2K`) is remembered in the friend's browser for 60 days and fills in the **Referral code** at checkout. The pre-order email then shows the referral code and any **store credit code**.

**Giving out referral codes.** While `VAUREL_SERVER` is empty, code requests arrive as emails. For each request:
1. Check the serial number and registration code against your card list (`registration-server/tools/output/cards-….csv`).
2. Make a code: `node registration-server/tools/referral-code.mjs "Maya Kerr"`.
3. Write it in your referral sheet (columns: code, owner name, email, serial, date). Then email it to the owner with their link: `https://vaurelwatches.github.io/vaurelwatches-site/collection.html?ref=MAYA-7Q2K`.

Once the server is connected, this all happens automatically, and the codes are stored in Cloudflare (`ref:` entries).

**When an order arrives with a referral code**, before taking $75 off the friend's first watch, check:
- the code is real (it's in your sheet, or in Cloudflare);
- the customer has never ordered before;
- the customer is not the code's owner: their name, email, shipping address and payment card are all different.

**After checkout.** Pressing "I have sent it" on the checkout page shows a Thank You screen with a "Give $75, Get $75" card linking to `refer.html`. When you reply to confirm a pre-order, add the referral offer to your email, for example:

> Thank you for your Vaurel pre-order. Your [watch] is confirmed, and we'll email your estimated delivery date soon.
> Love your Vaurel? Give $75, get $75: when it arrives, use the serial number and registration code on your warranty card at https://vaurelwatches.github.io/vaurelwatches-site/refer.html to get your personal code. Your friends get $75 off their first watch, and you get $75 in store credit for each friend who keeps theirs.

Once Shopify is on, customers finish on Shopify's own thank-you page. Add the offer to Shopify's order confirmation email by pasting `shopify/order-confirmation-referral.html` into Settings → Notifications → Order confirmation (the instructions are at the top of that file).

**Sending the referrer their $75**, once the friend's watch is delivered and **14 days have passed with no return**:
1. Make a credit code: `node registration-server/tools/referral-code.mjs CREDIT` gives one like `CREDIT-7Q2K`.
2. Note it in your sheet: credit code, amount ($75), referrer, friend's order, date sent, expiry (12 months), used on (order).
3. Email it to the referrer. When a customer enters a credit code at checkout, check it in your sheet, take it off their payment, and mark it used.

Once Stripe is connected, the $75 discounts and credit codes can be set up as Stripe promotion codes.

## Try It On (camera)

`tryon.html?id=<watch>` opens the visitor's camera, or a photo of their wrist, and places that Vaurel across their wrist, sized from their hand (approximate; the page says so and links the Size Guide). It follows the wrist as they move, and they can switch colours and collections, take a photo (saved or shared on their device) and pre-order.

- **How it works:** Google's MediaPipe hand tracker (open source, Apache 2.0) finds the wrist and the knuckles. The watch's size comes from the hand (average adult knuckle width and palm length, the larger of the two estimates, men's 64/80 mm and women's 57/72 mm, set in `HAND` in `js/tryon.js`) and the case width in `VAUREL_SIZES`. 12 o'clock points across the wrist towards the little finger, the way a watch is read, so it's the right way up on either wrist and however the phone is held. Visitors can also **Rotate** it, change its **Size** (remembered), **Reset** it and drag it into place.
- **Alive:** the second hand moves at the real time, 6 beats a second like the Miyota movements, and the balance wheel in the open heart swings 3 times a second. The cut-outs have the photographed second hand painted out, and its position, and the balance wheel's, are measured for each collection in `DIAL` in `tools/cutouts.py`.
- **Sharp:** it draws at the screen's full resolution (up to 2600 pixels), asks the camera for Full HD, and shrinks the watch in steps so it stays crisp. Everything runs in the visitor's browser: no image or video ever leaves their device. The tracker (about 17 MB, in `vendor/mediapipe/`) only downloads when someone opens Try It On.
- **The watches** are transparent cut-outs of each front photo: `images/watches/<id>/tryon.webp`, with their measurements in `js/tryon-cutouts.js`. After adding a watch or replacing a front photo, run `python3 tools/cutouts.py` (it explains how to install what it needs the first time). Then raise `CUTOUT_VERSION` in `js/tryon.js`.
- **Limits:** it's a photo of the watch, so it looks best from above with the whole hand in view and good light. With a 3D model of each watch from your manufacturer, it can be upgraded to a watch that turns in 3D, plus "View in 3D" / AR on iPhone and Android.
- The Privacy Policy says how the camera is used.

## Size Guide, Compare, Anatomy and the Founding 50

- **Sizes** for the Size Guide and Compare pages come from `window.VAUREL_SIZES` in `js/products.js` (millimetres, without the crown). Keep them the same as `VAUREL_SPECS`. The fit advice compares the lug to lug with the top of the wrist (about 37% of the wrist's circumference).
- **Anatomy of a Vaurel** is on the About page (`about.html#anatomy`). Each numbered dot has a position (`left` and `top`, in percent of the photo) and matches the detail with the same number in the list beside it; edit the text there. `js/anatomy.js` highlights them together.
- **The Founding 50 page** updates by itself from `sold` in `js/founding.js`: reserved numbers fill in, the count goes down, and it says which number the next founding owner receives.
- Watch pages link to all three ("See it on your wrist", "Compare watches", "Anatomy of a Vaurel"), the Founding box links to the Founding 50 page, and the footer lists Size Guide, Compare Watches and The Founding 50.

## Accessibility

The site aims for WCAG 2.1 level AA, and `accessibility.html` says so publicly. Every page has a "Skip to content" link for keyboard users, the footer headings and watch cards follow a correct heading order, links inside text are underlined, and the Home banner has a Pause / Play button for keyboard and screen reader users (it appears when focused; a tap or click on the banner also pauses it). Checked with the axe accessibility tester on all pages, in all four languages, on phone and computer: no issues found. When you add new text or photos, give every photo a short description (`alt`) and keep link text meaningful ("Read our FAQ", not "click here").

## Colour swatches and His & Hers

Each watch page shows round swatches for every colour in its collection, under the price: the dial colour inside a ring of the case colour (rose gold or steel). The current watch is circled, and tapping another opens it. The swatch colours are set in `DIAL_COLOURS` in `js/shop.js`, matched to each watch's `Dial` in `js/products.js`: add a colour there if you add a new dial.

When the other collection has a watch with exactly the same name (today Emerald Green, Midnight Blue and Espresso Brown), a **His & Hers** box shows it with its price, the price for both together, and **Pre-order the Pair**, which adds both to the bag.

## Watch specifications

Each watch page lists its specifications. The model's own case, dial and strap are in its `details` in `js/products.js`. The sizes, movement and water resistance shared by every men's or women's watch are in `window.VAUREL_SPECS` at the bottom of the same file, so a change there updates every watch in that collection.

| | Men's | Women's |
|---|---|---|
| Case size (without crown) | 34 × 40.7 mm | 26 × 31.2 mm |
| Lug to lug | 49 mm | 37.7 mm |
| Strap width | 22 mm | 16 mm |
| Movement | Miyota 8N24 automatic | Miyota 6T28 automatic |
| Water resistance | 5 ATM (50 m), every watch pressure tested | same |

Case thickness isn't listed yet: add it to `VAUREL_SPECS` and to the sizes answer in `faq.html` once you have it.

## Languages (French, Spanish, Arabic)

The English pages in the main folder are the originals. The French, Spanish and Arabic pages are copies in `fr/`, `es/` and `ar/`, built from the English pages and a translation file for each language: `i18n/fr.json`, `i18n/es.json`, `i18n/ar.json`. Each file maps the English text to its translation.

- **Visitors** see their device's language on their first visit (French, Spanish or Arabic; anything else stays English). The **Language** menu in the footer, next to the currency menu, changes it, and their choice is remembered. Links to a translated page always open in that language.
- **Arabic** pages read right to left, with Arabic fonts (Noto Naskh Arabic for headings, Tajawal for text).
- **Watch names** (Espresso Brown, Blush Ivory…) stay in English in every language, like Cartier's Tank or Santos.
- **Legal pages** (Terms, Privacy, Returns, Warranty) show a note that the English version applies if there's any difference. Please have the translations checked by a native speaker before launch, and the legal pages by a lawyer.
- **Order, review and registration emails** sent to you stay in English, and pre-order emails say which language the customer used, so you know to reply in it.
- `build` also writes **`sitemap.xml`** (every page and watch, in all four languages) and **`robots.txt`**. To help Google find the site, add it to [Google Search Console](https://search.google.com/search-console) and submit `sitemap.xml`. Search engines only read `robots.txt` at the root of a domain, so it starts working once the site has its own domain; until then the sitemap is submitted in Search Console.
- Google is told about the languages with `hreflang` links in each page's head (the site address is `SITE` at the top of `tools/i18n.py`: change it when the domain changes, then rebuild).

**After changing any English wording, or the `?v=` number, rebuild the translated pages** (Python 3, nothing to install):

```
python3 tools/i18n.py build
```

It lists how many texts each language is missing. New or changed English text shows in English on the translated pages until it's translated. To see exactly what's missing:

```
python3 tools/i18n.py missing fr
```

That prints the missing French texts as `"English": ""` pairs: fill in each translation and add them to `i18n/fr.json`, then run `build` again. Keep any HTML tags and `{placeholders}` (like `{name}` or `{total}`) exactly as they are; `build` warns if one is missing. `i18n/strings.json` lists every English text and where it's used. Don't edit the files in `fr/`, `es/`, `ar/` or `js/lang/` by hand: `build` replaces them.

In the scripts, visible text is written as `T("English text")` (from `js/i18n.js`), so it can be translated. The watch details and specifications in `js/products.js` are translated automatically.

## FAQ page

`faq.html` groups the questions into topics (Ordering, Shipping, Returns & Warranty, The Watch, Care, Gifting, About). Each question is a `<details>` block: to add one, copy a block into the right topic. `js/faq.js` adds the search box behaviour and builds the questions and answers for Google (FAQ structured data) from the page itself, so nothing else needs updating.

- Watch sizes are in the "What size are the watches?" answer (from the manufacturer's drawings). Case thickness is not listed yet: add a row to that table once you have it.
- Some questions can be linked to directly, for example `faq.html#q-size`, `#q-water`, `#q-delivery`, `#q-service`, `#q-founding`.
- If the Founding Edition, the referral amount or the service advice changes, update the matching answer too.

## Contact form

GitHub Pages can't process forms itself, so by default the form opens the visitor's email app, addressed to you. For messages that send straight from the page, create a free form at a service such as [Formspree](https://formspree.io) and replace the form's `action="mailto:..."` in `contact.html` with the URL they give you (you can also remove `enctype="text/plain"`).

## Publishing on GitHub Pages

1. Push to GitHub.
2. In the repository, go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select your branch (e.g. `main`) and folder `/ (root)`, then **Save**.
4. After a minute, the site will be live at the URL shown on that page.

To preview locally, open `index.html` in a browser.
