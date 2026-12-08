// Full is the old Premium feature set, now A$99 (was A$129).
// No discounts, windows or coupons. The browser cannot choose the amount.
//
// TODO: Create a Stripe Price for A$99.00 AUD, one-off, in test mode, and set
// STRIPE_PRICE_99 in Netlify. Do not reuse the existing A$129 Premium Price
// (STRIPE_PRICE_TRACKER_FULL). This change does not set that variable.
// Until STRIPE_PRICE_99 exists, a test-mode secret key checks out an inline
// price of 9900 cents so the charge is A$99. A live key is refused, so a
// deploy preview cannot take a live payment for this plan.
export const PREMIUM_AUD = 99;
export const PREVIOUS_PREMIUM_AUD = 129;

export function premiumPublic() {
  return { priceAud: PREMIUM_AUD, wasAud: PREVIOUS_PREMIUM_AUD, oneOff: true };
}

export function premiumCheckoutSelection(env = process.env) {
  const dedicated = String(env.STRIPE_PRICE_99 || "").trim();
  if (dedicated) return { price: dedicated, chargeAud: PREMIUM_AUD };
  const key = String(env.STRIPE_SECRET_KEY || "");
  const testMode = key.startsWith("sk_test_") || key.startsWith("rk_test_");
  if (testMode) return { price: null, inlineAudCents: 9900, chargeAud: PREMIUM_AUD };
  return { error: "Full isn't available to buy yet." };
}
