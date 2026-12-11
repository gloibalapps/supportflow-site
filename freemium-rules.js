// New accounts: a 7 day free trial with every feature, then read-only until
// Full is bought (A$129, once). Accounts created before this model keep what
// they had (30 day first month, then the free limits below).
// Full is the old Premium feature set: everything in Basic, two devices,
// and the overdue invoice payment tracker.
// Existing paid Basic (plan 1) and Premium (plan 2) stay on Full.
export const FREE_PARTICIPANT_CAP = 1;
export const FREE_MANAGER_CAP = 1;
// Before this model, new accounts received 5 invoice credits for 30 days.
// The free version now keeps 4 invoices each calendar month.
export const FREE_INVOICES_PER_MONTH = 4;
export const FULL_PRICE_AUD = 129;
export const PREVIOUS_PREMIUM_AUD = 129;
export const TRIAL_DAYS = 7;
export const LEGACY_TRIAL_DAYS = 30;

export function grantTrial(now = new Date()) {
  const started = now instanceof Date ? now : new Date(now);
  return { startedAt: started.toISOString(), ineligible: false, days: TRIAL_DAYS, readOnlyAfter: true };
}

// A saved real account with no trial start is an existing account.
// Do not start a first month for it.
export function existingTrialRecord(trial) {
  if (trial && typeof trial.startedAt === "string" && trial.startedAt) {
    const kept = { startedAt: trial.startedAt, ineligible: false };
    if (trial.days) kept.days = trial.days;
    if (trial.readOnlyAfter) kept.readOnlyAfter = true;
    return kept;
  }
  return { startedAt: null, ineligible: true };
}

export function trialStatus(trial, now = new Date()) {
  const nowMs = (now instanceof Date ? now : new Date(now)).getTime();
  const started = trial && trial.startedAt ? new Date(trial.startedAt) : null;
  if (!started || Number.isNaN(started.getTime())) {
    return { active: false, expired: false, ineligible: !!(trial && trial.ineligible), readOnly: false, newModel: false, daysLeft: 0, endsAt: null };
  }
  const days = Number(trial.days) > 0 ? Number(trial.days) : LEGACY_TRIAL_DAYS;
  const endsMs = started.getTime() + days * 86400000;
  const leftMs = endsMs - nowMs;
  if (leftMs <= 0) {
    return { active: false, expired: true, ineligible: true, readOnly: !!trial.readOnlyAfter, newModel: !!trial.readOnlyAfter, daysLeft: 0, endsAt: new Date(endsMs).toISOString() };
  }
  return {
    active: true,
    expired: false,
    ineligible: false,
    readOnly: false,
    newModel: !!trial.readOnlyAfter,
    daysLeft: Math.max(1, Math.ceil(leftMs / 86400000)),
    endsAt: new Date(endsMs).toISOString(),
  };
}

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
  if (plan >= 1 && status === "active") return true;
  return !!(account.trial && trialStatus(account.trial, account.now || new Date()).active);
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

// New-model accounts whose 7 day trial ended and who have not bought Full are
// read-only: they can still open, export and back up their records, but cannot
// add participants, plan managers or invoices.
export function isReadOnly(account) {
  if (!account || isFullAccess(account)) return false;
  return !!(account.trial && trialStatus(account.trial, account.now || new Date()).readOnly);
}

export function participantGate(participants, account) {
  const full = isFullAccess(account);
  if (isReadOnly(account)) return { allowed: false, full: false, count: Array.isArray(participants) ? participants.length : 0, cap: 0, reason: "trialEnded" };
  const count = Array.isArray(participants) ? participants.length : 0;
  if (full) return { allowed: true, full: true, count, cap: null, reason: null };
  const allowed = count < FREE_PARTICIPANT_CAP;
  return { allowed, full: false, count, cap: FREE_PARTICIPANT_CAP, reason: allowed ? null : "participants" };
}

export function managerGate(managers, account) {
  const full = isFullAccess(account);
  if (isReadOnly(account)) return { allowed: false, full: false, count: Array.isArray(managers) ? managers.length : 0, cap: 0, reason: "trialEnded" };
  const count = Array.isArray(managers) ? managers.length : 0;
  if (full) return { allowed: true, full: true, count, cap: null, reason: null };
  const allowed = count < FREE_MANAGER_CAP;
  return { allowed, full: false, count, cap: FREE_MANAGER_CAP, reason: allowed ? null : "managers" };
}

export function invoiceGate(invoices, now, account) {
  const full = isFullAccess(account);
  const month = calendarMonthKey(now);
  if (isReadOnly(account)) return { allowed: false, full: false, used: 0, cap: 0, month, reason: "trialEnded" };
  const used = (Array.isArray(invoices) ? invoices : []).filter((inv) => invoiceMonth(inv) === month).length;
  if (full) return { allowed: true, full: true, used, cap: null, month, reason: null };
  const allowed = used < FREE_INVOICES_PER_MONTH;
  return { allowed, full: false, used, cap: FREE_INVOICES_PER_MONTH, month, reason: allowed ? null : "invoices" };
}

export function featureAllowed(feature, account) {
  if (!GATED_FEATURES.includes(feature)) return true;
  return isFullAccess(account);
}
