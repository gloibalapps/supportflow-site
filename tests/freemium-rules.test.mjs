// Free tier limits and the A$129 full licence (old Premium feature set).
import test from "node:test";
import assert from "node:assert/strict";
import {
  FREE_PARTICIPANT_CAP,
  FREE_MANAGER_CAP,
  FREE_INVOICES_PER_MONTH,
  FULL_PRICE_AUD,
  PREVIOUS_PREMIUM_AUD,
  FULL_INCLUDES,
  isFullAccess,
  isReadOnly,
  deviceCapForPlan,
  participantGate,
  managerGate,
  invoiceGate,
  featureAllowed,
  grantTrial,
  existingTrialRecord,
  trialStatus,
} from "../freemium-rules.js";

const inv = (date) => ({ id: date, date, status: "draft" });
const jan = new Date(2026, 0, 20, 12, 0, 0);
const feb = new Date(2026, 1, 1, 12, 0, 0);

test("free tier allows one participant and blocks the second", () => {
  assert.equal(FREE_PARTICIPANT_CAP, 1);
  assert.equal(FREE_MANAGER_CAP, 1);
  assert.equal(participantGate([], {}).allowed, true);
  const one = participantGate([{ id: "p1" }], {});
  assert.equal(one.allowed, false);
  assert.equal(one.reason, "participants");
  assert.equal(one.cap, 1);
});

test("free tier allows one plan manager and blocks the second", () => {
  assert.equal(managerGate([], {}).allowed, true);
  const blocked = managerGate([{ id: "m1" }], {});
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.reason, "managers");
  assert.equal(blocked.cap, 1);
  assert.equal(managerGate([{ id: "m1" }, { id: "m2" }], { plan: 1, status: "active" }).allowed, true);
  assert.equal(managerGate([{ id: "m1" }, { id: "m2" }], { demo: true }).allowed, true);
});

test("demo mode unlocks every feature that is locked on the free version", () => {
  const demo = { demo: true };
  assert.equal(isFullAccess(demo), true);
  for (const feature of ["overdueReminders", "encryptedBackups", "taxReports", "tidyUp"]) {
    assert.equal(featureAllowed(feature, {}), false);
    assert.equal(featureAllowed(feature, demo), true);
  }
  assert.equal(participantGate([{ id: "a" }, { id: "b" }], demo).allowed, true);
  assert.equal(invoiceGate([inv("2026-01-01"), inv("2026-01-02"), inv("2026-01-03"), inv("2026-01-04")], jan, demo).allowed, true);
});

test("a full licence removes the participant cap", () => {
  const many = Array.from({ length: 5 }, (_, i) => ({ id: "p" + i }));
  assert.equal(participantGate(many, { plan: 1, status: "active" }).allowed, true);
  assert.equal(participantGate(many, { plan: 2, status: "active" }).allowed, true);
  assert.equal(participantGate(many, { lifetime: true }).allowed, true);
});

test("free tier allows 4 invoices in a calendar month and blocks the 5th", () => {
  assert.equal(FREE_INVOICES_PER_MONTH, 4);
  const four = [inv("2026-01-02"), inv("2026-01-09"), inv("2026-01-16"), inv("2026-01-28")];
  assert.equal(invoiceGate(four.slice(0, 3), jan, {}).allowed, true);
  const blocked = invoiceGate(four, jan, {});
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.reason, "invoices");
  assert.equal(blocked.used, 4);
  assert.equal(blocked.month, "2026-01");
});

test("the monthly invoice cap resets on the next calendar month", () => {
  const four = [inv("2026-01-02"), inv("2026-01-09"), inv("2026-01-16"), inv("2026-01-28")];
  assert.equal(invoiceGate(four, jan, {}).allowed, false);
  const next = invoiceGate(four, feb, {});
  assert.equal(next.allowed, true);
  assert.equal(next.used, 0);
  assert.equal(next.month, "2026-02");
});

test("overdue reminders, encrypted backups, tax reports, and tidy up are locked on free", () => {
  for (const feature of ["overdueReminders", "encryptedBackups", "taxReports", "tidyUp"]) {
    assert.equal(featureAllowed(feature, {}), false);
    assert.equal(featureAllowed(feature, { plan: 0 }), false);
  }
});

test("tidy up is locked on free and unlocked for paid Basic and Premium", () => {
  assert.equal(featureAllowed("tidyUp", {}), false);
  assert.equal(featureAllowed("tidyUp", { plan: 1, status: "active" }), true);
  assert.equal(featureAllowed("tidyUp", { plan: 2, status: "active" }), true);
  assert.equal(featureAllowed("tidyUp", { lifetime: true }), true);
  assert.ok(FULL_INCLUDES.includes("NDIS compliance notes"));
});

test("full licence unlocks every gated feature and both device slots", () => {
  assert.equal(FULL_PRICE_AUD, 129);
  assert.equal(PREVIOUS_PREMIUM_AUD, 129);
  const accounts = [
    { plan: 1, status: "active" },
    { plan: 2, status: "active" },
    { lifetime: true },
    { credit_balance: 99999 },
    { full: true },
  ];
  for (const account of accounts) {
    assert.equal(isFullAccess(account), true);
    for (const feature of ["overdueReminders", "encryptedBackups", "taxReports", "tidyUp"]) {
      assert.equal(featureAllowed(feature, account), true);
    }
    assert.equal(participantGate([{ id: "a" }, { id: "b" }], account).allowed, true);
    assert.equal(invoiceGate([inv("2026-01-01"), inv("2026-01-02"), inv("2026-01-03"), inv("2026-01-04")], jan, account).allowed, true);
  }
  assert.equal(deviceCapForPlan(1), 2);
  assert.equal(deviceCapForPlan(2), 2);
});

test("a legacy first month is full access and ends after 30 days", () => {
  const start = new Date("2026-11-01T00:00:00.000Z");
  const trial = { startedAt: start.toISOString(), ineligible: false };
  const during = new Date("2026-11-20T00:00:00.000Z");
  const status = trialStatus(trial, during);
  assert.equal(status.active, true);
  assert.equal(status.expired, false);
  assert.equal(status.daysLeft, 11);
  assert.equal(isFullAccess({ trial, now: during }), true);
  assert.equal(featureAllowed("tidyUp", { trial, now: during }), true);
  assert.equal(participantGate([{ id: "a" }, { id: "b" }], { trial, now: during }).allowed, true);
  const lastMoment = new Date(start.getTime() + 30 * 86400000 - 1);
  assert.equal(trialStatus(trial, lastMoment).active, true);
  assert.equal(trialStatus(trial, lastMoment).daysLeft, 1);
  const ended = new Date(start.getTime() + 30 * 86400000);
  const after = trialStatus(trial, ended);
  assert.equal(after.active, false);
  assert.equal(after.expired, true);
  assert.equal(after.daysLeft, 0);
  assert.equal(isFullAccess({ trial, now: ended }), false);
  assert.equal(featureAllowed("encryptedBackups", { trial, now: ended }), false);
  assert.equal(participantGate([{ id: "a" }], { trial, now: ended }).allowed, false);
  assert.equal(isFullAccess({ trial, now: ended, plan: 1, status: "active" }), true);
});

test("an existing saved account does not receive a new first month", () => {
  const existing = existingTrialRecord(undefined);
  assert.equal(existing.ineligible, true);
  assert.equal(existing.startedAt, null);
  assert.equal(trialStatus(existing, new Date("2026-11-01T00:00:00.000Z")).active, false);
  assert.equal(isFullAccess({ trial: existing, now: new Date("2026-11-01T00:00:00.000Z") }), false);
  const kept = existingTrialRecord({ startedAt: "2026-11-01T00:00:00.000Z", ineligible: false });
  assert.equal(kept.startedAt, "2026-11-01T00:00:00.000Z");
  assert.equal(kept.ineligible, false);
});

test("a revoked or unpaid account is not full", () => {
  assert.equal(isFullAccess(null), false);
  assert.equal(isFullAccess({ plan: 2, status: "revoked" }), false);
  assert.equal(isFullAccess({ plan: 0, status: "active" }), false);
  assert.equal(deviceCapForPlan(0), 0);
});

test("a new 7 day trial is full access, then read-only until Full", () => {
  const start = new Date("2026-12-01T00:00:00.000Z");
  const trial = grantTrial(start);
  assert.equal(trial.days, 7);
  assert.equal(trial.readOnlyAfter, true);
  const during = new Date("2026-12-05T00:00:00.000Z");
  assert.equal(trialStatus(trial, during).active, true);
  assert.equal(trialStatus(trial, during).daysLeft, 3);
  assert.equal(isFullAccess({ trial, now: during }), true);
  const ended = new Date(start.getTime() + 7 * 86400000);
  assert.equal(trialStatus(trial, ended).expired, true);
  assert.equal(isFullAccess({ trial, now: ended }), false);
  assert.equal(isReadOnly({ trial, now: ended }), true);
  assert.equal(isReadOnly({ trial, now: during }), false);
  assert.equal(participantGate([], { trial, now: ended }).allowed, false);
  assert.equal(managerGate([], { trial, now: ended }).allowed, false);
  assert.equal(invoiceGate([], ended, { trial, now: ended }).allowed, false);
  assert.equal(isFullAccess({ trial, now: ended, plan: 1, status: "active" }), true);
  assert.equal(isReadOnly({ trial, now: ended, plan: 1, status: "active" }), false);
});
