/* ==========================================================================
   Vaurel — product list
   This is the one place to edit watches. The Home page, Collection page,
   watch pages and the bag all read from here.

   For each watch:
     id          short unique name used in the page address (lowercase, dashes)
     name        the watch name shown on the site
     collection  "men" or "women" (the same name can be used in both)
     type        small label above the name (e.g. "Automatic")
     price       price in US dollars, as a plain number (no $ or commas)
     featured    1, 2 or 3 to show it on the Home page in that order (false to hide)
     details     the model's own specs (case, dial, strap); sizes, movement and
                 water resistance shared by a collection are in VAUREL_SPECS below
     description short paragraph on the watch page
     angles      the photos, in order. For each angle there must be two files:
                   images/watches/<id>/<angle>.jpg      (large, for the watch page)
                   images/watches/<id>/<angle>-sm.jpg   (small, for grids and the bag)
                 To add an angle, add both files and its name here, e.g. ["front", "side", "back"].
                 Named angles get a friendly label on the watch page: front, dial, side, back, wrist.

   Names and details follow the Vaurel men's and women's catalogues.
   NOTE: men's watches are $995 and women's $945; set individual prices here if they ever differ.
   ========================================================================== */
window.VAUREL_PRODUCTS = [
  {
    id: "mens-emerald-green",
    name: "Emerald Green",
    collection: "men",
    type: "Automatic",
    price: 995,
    featured: false,
    angles: ["front", "dial", "side", "back", "wrist"],
    details: { Case: "Rose gold-tone stainless steel", Dial: "Green", Strap: "Genuine leather, green" },
    description: "A deep green dial framed in a warm rose gold-tone case, with Vaurel's signature V opening onto the automatic movement beneath. Finished on a green genuine leather strap."
  },
  {
    id: "mens-midnight-blue",
    name: "Midnight Blue",
    collection: "men",
    type: "Automatic",
    price: 995,
    featured: false,
    angles: ["front", "dial", "side", "back", "wrist"],
    details: { Case: "Polished stainless steel", Dial: "Blue", Strap: "Genuine leather, blue" },
    description: "A midnight blue dial in polished stainless steel, finished with a matching blue genuine leather strap."
  },
  {
    id: "mens-obsidian-black",
    name: "Obsidian Black",
    collection: "men",
    type: "Automatic",
    price: 995,
    featured: false,
    angles: ["front", "dial", "side", "back", "wrist"],
    details: { Case: "Rose gold-tone stainless steel", Dial: "Black", Strap: "Genuine leather, black" },
    description: "A black dial in a rose gold-tone case on black genuine leather: the most classic pairing in the collection."
  },
  {
    id: "mens-silver-ivory",
    name: "Silver Ivory",
    collection: "men",
    type: "Automatic",
    price: 995,
    featured: 3,
    angles: ["front", "dial", "side", "back", "wrist"],
    details: { Case: "Polished stainless steel", Dial: "Silver", Strap: "Genuine leather, black" },
    description: "A bright silver dial in polished stainless steel on black genuine leather, crisp and understated."
  },
  {
    id: "mens-espresso-brown",
    name: "Espresso Brown",
    collection: "men",
    type: "Automatic",
    price: 995,
    featured: 2,
    angles: ["front", "dial", "side", "back", "wrist"],
    details: { Case: "Rose gold-tone stainless steel", Dial: "Brown", Strap: "Genuine leather, brown" },
    description: "A rich brown dial in a rose gold-tone case, paired with a brown genuine leather strap."
  },
  {
    id: "womens-blush-ivory",
    name: "Blush Ivory",
    collection: "women",
    type: "Automatic",
    price: 945,
    featured: 1,
    angles: ["front", "dial", "side", "back", "wrist"],
    details: { Case: "Polished stainless steel", Dial: "Ivory", Strap: "Genuine leather, blush" },
    description: "A soft ivory dial in polished stainless steel, paired with a blush genuine leather strap."
  },
  {
    id: "womens-rose-pink",
    name: "Rose Pink",
    collection: "women",
    type: "Automatic",
    price: 945,
    featured: false,
    angles: ["front", "dial", "side", "back", "wrist"],
    details: { Case: "Rose gold-tone stainless steel", Dial: "Rose pink", Strap: "Genuine leather, blush" },
    description: "A rose pink dial set in a warm rose gold-tone case, on a blush genuine leather strap."
  },
  {
    id: "womens-midnight-blue",
    name: "Midnight Blue",
    collection: "women",
    type: "Automatic",
    price: 945,
    featured: false,
    angles: ["front", "dial", "side", "back", "wrist"],
    details: { Case: "Polished stainless steel", Dial: "Blue", Strap: "Genuine leather, blue" },
    description: "A midnight blue dial in polished stainless steel, finished with a matching blue genuine leather strap."
  },
  {
    id: "womens-emerald-green",
    name: "Emerald Green",
    collection: "women",
    type: "Automatic",
    price: 945,
    featured: false,
    angles: ["front", "dial", "side", "back", "wrist"],
    details: { Case: "Rose gold-tone stainless steel", Dial: "Green", Strap: "Genuine leather, green" },
    description: "A deep green dial framed in a warm rose gold-tone case, with a matching green genuine leather strap."
  },
  {
    id: "womens-espresso-brown",
    name: "Espresso Brown",
    collection: "women",
    type: "Automatic",
    price: 945,
    featured: false,
    angles: ["front", "dial", "side", "back", "wrist"],
    details: { Case: "Rose gold-tone stainless steel", Dial: "Brown", Strap: "Genuine leather, brown" },
    description: "A rich brown dial in a rose gold-tone case, paired with a brown genuine leather strap."
  }
];

/* ==========================================================================
   Specifications shared by every watch in a collection, shown on each watch
   page after the model's own details (case, dial, strap). Sizes are from the
   manufacturer's drawings, measured without the crown. When you know the
   case thickness, add a line such as  Thickness: "10.5 mm",  to each.
   ========================================================================== */
window.VAUREL_SPECS = {
  men: {
    "Case size": "34 \u00d7 40.7 mm",
    "Lug to lug": "49 mm",
    "Strap width": "22 mm",
    Movement: "Miyota 8N24 automatic, Japan",
    "Water resistance": "5 ATM (50 m), every watch pressure tested",
  },
  women: {
    "Case size": "26 \u00d7 31.2 mm",
    "Lug to lug": "37.7 mm",
    "Strap width": "16 mm",
    Movement: "Miyota 6T28 automatic, Japan",
    "Water resistance": "5 ATM (50 m), every watch pressure tested",
  },
};

/* Sizes in millimetres, without the crown, for the Size Guide and Compare pages.
   Keep them the same as VAUREL_SPECS above. Add thickness when you have it. */
window.VAUREL_SIZES = {
  men: { width: 34, height: 40.7, lugToLug: 49, strap: 22, dial: 34 },
  women: { width: 26, height: 31.2, lugToLug: 37.7, strap: 16, dial: 26 },
};

// Photo version: raise this number whenever you replace watch photos (keeping the same
// file names), so visitors' browsers load the new photos instead of saved old copies.
window.VAUREL_PHOTO_VERSION = 2;

// The address of the Vaurel server (registration-server/ in this repository), e.g.
// "https://vaurel-registration.your-name.workers.dev". It powers watch registration,
// reviews and referral codes. While it is empty, those forms send an email instead.
window.VAUREL_SERVER = "";
