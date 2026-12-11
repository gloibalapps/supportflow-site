// Full is the old Premium feature set, A$99 once. It uses a dedicated A$99
// Stripe Price (STRIPE_PRICE_99) when set, otherwise Checkout is created with an
// inline A$99 price (9900 cents, GST inclusive). The old A$129 Price
// (STRIPE_PRICE_TRACKER_FULL) is never charged. No discounts, windows or coupons.
// The browser cannot choose the amount.
export const PREMIUM_AUD = 99;
export const PREVIOUS_PREMIUM_AUD = 129;

export function premiumPublic() {
  return { priceAud: PREMIUM_AUD, oneOff: true };
}

export function premiumCheckoutSelection(env = process.env) {
  const dedicated = String(env.STRIPE_PRICE_99 || "").trim();
  if (dedicated) return { price: dedicated, chargeAud: PREMIUM_AUD };
  return { price: null, inlineAudCents: PREMIUM_AUD * 100, chargeAud: PREMIUM_AUD };
}
