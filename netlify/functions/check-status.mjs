// The app calls this on load to ask whether this device already has a paid
// Full licence (the old lifetime credit balance). Read-only. The free tier
// does not expire and does not grant starter credits.
//
// Set in Netlify: Site configuration → Environment variables
//   SUPABASE_URL          same as stripe-webhook.mjs
//   SUPABASE_SERVICE_KEY  same as stripe-webhook.mjs
//
// Responses:
//   { status: "ok", lifetime: true, full: true }     paid lifetime / Full balance
//   { status: "ok", freeTier: true, expired: false } trial or free tier
//   { status: "none", freeTier: true }
//   { status: "unconfigured" | "error", freeTier: true }

const FREE_TIER = { freeTier: true, expired: false, credits: 0 };

const json = (obj) =>
  new Response(JSON.stringify(obj), { status: 200, headers: { "Content-Type": "application/json" } });

export default async (req) => {
  const url = new URL(req.url);
  const deviceRef = url.searchParams.get("ref");

  if (!deviceRef) return json({ status: "none", ...FREE_TIER });

  const supaConfigured = process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY;
  if (!supaConfigured) {
    return json({ status: "unconfigured", ...FREE_TIER });
  }

  try {
    const resp = await fetch(
      `${process.env.SUPABASE_URL}/rest/v1/accounts?id=eq.${encodeURIComponent(deviceRef)}` +
        `&select=credit_balance,credits_expire_at,free_credits_remaining`,
      {
        headers: {
          apikey: process.env.SUPABASE_SERVICE_KEY,
          Authorization: `Bearer ${process.env.SUPABASE_SERVICE_KEY}`,
        },
      }
    );
    if (!resp.ok) throw new Error(`Supabase ${resp.status}`);
    const account = (await resp.json())?.[0];
    if (!account) return json({ status: "none", ...FREE_TIER });

    const expiresAt = account.credits_expire_at ? new Date(account.credits_expire_at) : null;
    const balance = Number(account.credit_balance) || 0;
    // Lifetime / older paid balance: the webhook sets credit_balance to 99999
    // and the expiry to 2099. Treat that as Full. Do not expire the free tier.
    const lifetime = balance >= 99999 || (balance >= 90000 && expiresAt && !Number.isNaN(expiresAt.getTime()) && expiresAt.getUTCFullYear() >= 2090);
    if (lifetime) return json({ status: "ok", credits: balance, expired: false, lifetime: true, full: true, expiresAt: null });
    return json({ status: "ok", ...FREE_TIER });
  } catch {
    // A failed check should never brick the app. The caller treats "error"
    // as "couldn't confirm", not as "no credits".
    return json({ status: "error", credits: 0 });
  }
};
