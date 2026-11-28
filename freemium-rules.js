// Free forever, plus one Full licence.
// Full is the old Premium feature set: everything in Basic, two devices,
// and the overdue invoice payment tracker. Price is A$99 (was A$129).
// Existing paid Basic (plan 1) and Premium (plan 2) stay on Full.
export const FREE_PARTICIPANT_CAP = 1;
export const FREE_MANAGER_CAP = 1;
// Before this model, new accounts received 5 invoice credits for 30 days.
// The free version now keeps 4 invoices each calendar month.
export const FREE_INVOICES_PER_MONTH = 4;
export const FULL_PRICE_AUD = 99;
export const PREVIOUS_PREMIUM_AUD = 129;

export const GATED_FEATURES = Object.freeze([
  "overdueReminders",
  "encryptedBackups",
  "taxReports",
  "tidyUp",
]);

export const FULL_INCLUDES = Object.freeze([
  "Unlimited participants and invoices",
  "Two devices",
  "Overdue payment reminders",
  "Encrypted backups to Google Drive or OneDrive",
  "Tax and expense reports",
  "NDIS compliance notes",
]);

export function isFullAccess(account) {
  if (!account) return false;
  if (account.full === true || account.lifetime === true || account.demo === true) return true;
  const balance = Number(account.creditBalance ?? account.credit_balance) || 0;
  if (balance >= 99999) return true;
  const exp = account.expiresAt || account.credits_expire_at;
  if (balance >= 90000 && exp && new Date(exp).getUTCFullYear() >= 2090) return true;
  const plan = Number(account.plan) || 0;
  const status = account.status == null ? "active" : account.status;
  return plan >= 1 && status === "active";
}

// Full uses the old Premium device count. A paid Basic row (plan 1) is treated as Full.
export function deviceCapForPlan(plan) {
  return (Number(plan) || 0) >= 1 ? 2 : 0;
}

export function calendarMonthKey(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function invoiceMonth(inv) {
  return String((inv && (inv.date || inv.createdAt)) || "").slice(0, 7);
}

export function participantGate(participants, account) {
  const full = isFullAccess(account);
  const count = Array.isArray(participants) ? participants.length : 0;
  if (full) return { allowed: true, full: true, count, cap: null, reason: null };
  const allowed = count < FREE_PARTICIPANT_CAP;
  return { allowed, full: false, count, cap: FREE_PARTICIPANT_CAP, reason: allowed ? null : "participants" };
}

export function managerGate(managers, account) {
  const full = isFullAccess(account);
  const count = Array.isArray(managers) ? managers.length : 0;
  if (full) return { allowed: true, full: true, count, cap: null, reason: null };
  const allowed = count < FREE_MANAGER_CAP;
  return { allowed, full: false, count, cap: FREE_MANAGER_CAP, reason: allowed ? null : "managers" };
}

export function invoiceGate(invoices, now, account) {
  const full = isFullAccess(account);
  const month = calendarMonthKey(now);
  const used = (Array.isArray(invoices) ? invoices : []).filter((inv) => invoiceMonth(inv) === month).length;
  if (full) return { allowed: true, full: true, used, cap: null, month, reason: null };
  const allowed = used < FREE_INVOICES_PER_MONTH;
  return { allowed, full: false, used, cap: FREE_INVOICES_PER_MONTH, month, reason: allowed ? null : "invoices" };
}

export function featureAllowed(feature, account) {
  if (!GATED_FEATURES.includes(feature)) return true;
  return isFullAccess(account);
}
