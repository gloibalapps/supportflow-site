// Full is the old Premium feature set, A$129 once. It uses the existing A$129
// Stripe Price (STRIPE_PRICE_TRACKER_FULL). No discounts, windows or coupons.
// The browser cannot choose the amount.
// A test-mode secret key with no Price set checks out an inline price of 12900
// cents. A live key without the Price is refused.
export const PREMIUM_AUD = 129;
export const PREVIOUS_PREMIUM_AUD = 129;

export function premiumPublic() {
  return { priceAud: PREMIUM_AUD, oneOff: true };
}

export function premiumCheckoutSelection(env = process.env) {
  const dedicated = String(env.STRIPE_PRICE_TRACKER_FULL || "").trim();
  if (dedicated) return { price: dedicated, chargeAud: PREMIUM_AUD };
  const key = String(env.STRIPE_SECRET_KEY || "");
  const testMode = key.startsWith("sk_test_") || key.startsWith("rk_test_");
  if (testMode) return { price: null, inlineAudCents: 12900, chargeAud: PREMIUM_AUD };
  return { error: "Full isn't available to buy yet." };
}
