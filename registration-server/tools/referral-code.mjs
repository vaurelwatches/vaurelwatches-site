// Makes a referral code by hand (while the server isn't connected yet):
//   node tools/referral-code.mjs "Maya Kerr"      ->  MAYA-7Q2K
// Write it down with the owner's name, email and watch serial (see the main README).
import { referralPrefix, randomChars } from "../src/watches.js";
const name = process.argv.slice(2).join(" ");
if (!name) { console.error('Example: node tools/referral-code.mjs "Maya Kerr"'); process.exit(1); }
console.log(referralPrefix(name) + "-" + randomChars(4));
