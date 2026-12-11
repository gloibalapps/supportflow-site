# SupportFlow pricing

**7 day free trial, then one Full licence. No subscription.**

| Option | Price (AUD) | What you get |
|---|---:|---|
| Free trial | A$0 for 7 days | Every feature for 7 days. After that SupportFlow is read-only: records can be opened and exported, but participants, plan managers and invoices cannot be added until Full is unlocked. |
| Full | A$129 once | Unlimited participants, plan managers and invoices, two devices, reminders, backups, reports, and NDIS compliance notes. |

Accounts created before the 7 day trial keep their earlier terms (first 30 days with every feature, then 1 participant, 1 plan manager and 4 invoices a month). People who already paid keep full access. NDIS compliance notes organise a note into NDIS compliance sections. They do not guarantee compliance.

SMS alerts are not included.

Full is sold at checkout using the existing A$129 Stripe Price (`STRIPE_PRICE_TRACKER_FULL`). In Stripe test mode with no Price set, checkout uses an inline A$129 price.

---

Older credit-pack pricing (Build 27, legacy):

# SupportFlow pricing — Build 27

**No monthly subscription. No monthly fees. Pay only when you invoice.**

New accounts received **5 free invoice credits**.

| Pack | Price (AUD) | Invoice credits |
|---|---:|---:|
| Casual | $7.99 | 10 |
| Most Popular | $19.99 | 30 |
| Best Value | $39.99 | 100 |

Credits are valid for 30 days. Buying more credits while your window is open adds them to your balance and resets the 30-day window; once credits expire, a new purchase starts a fresh balance and a new 30-day window. Creating, editing and previewing drafts is free. One credit is consumed when an invoice is finalised. A 24-hour correction rule is reserved for accidental finalisation so a genuine correction does not unfairly consume another credit.

SupportFlow Pro remains separate from invoice-volume credits and is reserved for advanced business dashboards, reporting, exports and analytics.

**Implementation note:** paid credits must only be added after server-side payment confirmation. The browser/client must never be trusted to grant paid credits.
