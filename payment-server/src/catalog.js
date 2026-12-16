/* ==========================================================================
   Vaurel payments: the price list the server trusts.
   Prices are in US dollars. Keep this the same as js/products.js
   (npm test checks that they match).
   ========================================================================== */

export const WATCHES = {
  "mens-emerald-green": { name: "Emerald Green", collection: "men", price: 1395 },
  "mens-midnight-blue": { name: "Midnight Blue", collection: "men", price: 1395 },
  "mens-obsidian-black": { name: "Obsidian Black", collection: "men", price: 1395 },
  "mens-silver-ivory": { name: "Silver Ivory", collection: "men", price: 1395 },
  "mens-espresso-brown": { name: "Espresso Brown", collection: "men", price: 1395 },
  "womens-blush-ivory": { name: "Blush Ivory", collection: "women", price: 1395 },
  "womens-rose-pink": { name: "Rose Pink", collection: "women", price: 1395 },
  "womens-midnight-blue": { name: "Midnight Blue", collection: "women", price: 1395 },
  "womens-emerald-green": { name: "Emerald Green", collection: "women", price: 1395 },
  "womens-espresso-brown": { name: "Espresso Brown", collection: "women", price: 1395 },
};

// Countries Stripe will ship to. Russia and Belarus are left out because US export rules
// restrict sending luxury goods such as watches there.
export const SHIPPING_COUNTRIES = ["AC", "AD", "AE", "AF", "AG", "AI", "AL", "AM", "AO", "AQ", "AR", "AT", "AU", "AW", "AX", "AZ", "BA", "BB", "BD", "BE", "BF", "BG", "BH", "BI", "BJ", "BL", "BM", "BN", "BO", "BQ", "BR", "BS", "BT", "BV", "BW", "BZ", "CA", "CD", "CF", "CG", "CH", "CI", "CK", "CL", "CM", "CN", "CO", "CR", "CV", "CW", "CY", "CZ", "DE", "DJ", "DK", "DM", "DO", "DZ", "EC", "EE", "EG", "EH", "ER", "ES", "ET", "FI", "FJ", "FK", "FO", "FR", "GA", "GB", "GD", "GE", "GF", "GG", "GH", "GI", "GL", "GM", "GN", "GP", "GQ", "GR", "GS", "GT", "GU", "GW", "GY", "HK", "HN", "HR", "HT", "HU", "ID", "IE", "IL", "IM", "IN", "IO", "IQ", "IS", "IT", "JE", "JM", "JO", "JP", "KE", "KG", "KH", "KI", "KM", "KN", "KR", "KW", "KY", "KZ", "LA", "LB", "LC", "LI", "LK", "LR", "LS", "LT", "LU", "LV", "LY", "MA", "MC", "MD", "ME", "MF", "MG", "MK", "ML", "MM", "MN", "MO", "MQ", "MR", "MS", "MT", "MU", "MV", "MW", "MX", "MY", "MZ", "NA", "NC", "NE", "NG", "NI", "NL", "NO", "NP", "NR", "NU", "NZ", "OM", "PA", "PE", "PF", "PG", "PH", "PK", "PL", "PM", "PN", "PR", "PS", "PT", "PY", "QA", "RE", "RO", "RS", "RW", "SA", "SB", "SC", "SD", "SE", "SG", "SH", "SI", "SJ", "SK", "SL", "SM", "SN", "SO", "SR", "SS", "ST", "SV", "SX", "SZ", "TA", "TC", "TD", "TF", "TG", "TH", "TJ", "TK", "TL", "TM", "TN", "TO", "TR", "TT", "TV", "TW", "TZ", "UA", "UG", "US", "UY", "UZ", "VA", "VC", "VE", "VG", "VN", "VU", "WF", "WS", "XK", "YE", "YT", "ZA", "ZM", "ZW"];
