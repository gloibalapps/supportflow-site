// The 5-invoice / 30-day trial is retired. Free does not expire.
// hashIp stays so older call sites keep a stable helper.
import { createHash } from "node:crypto";
export const FREE_OFFER = Object.freeze({ invoices: 0, days: 0, maxGrantsPerIpPer30Days: 0 });

// Salted so raw IPs are never stored. Salt: FREE_OFFER_IP_SALT env var.
export function hashIp(ip, salt = "") {
  if (!ip) return null;
  return createHash("sha256").update(`${salt}|${String(ip).trim()}`).digest("hex").slice(0, 32);
}

export function clientIp(req) {
  const h = (n) => req.headers.get(n) || "";
  return h("x-nf-client-connection-ip") || h("x-forwarded-for").split(",")[0].trim() || null;
}

// The trial banner is gone. Always null so nothing counts down a 30-day window.
export function offerState() {
  return null;
}
