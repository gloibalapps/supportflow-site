# SupportFlow pricing

**Free forever, or one Full licence. No subscription.**

| Option | Price (AUD) | What you get |
|---|---:|---|
| Free | A$0 | The first 30 days include every feature. After that: 1 participant, 1 plan manager, 4 invoices each calendar month. Locked after the first month: overdue payment reminders, encrypted backups, tax and expense reports, and NDIS compliance notes. |
| Full | A$99 once | Keeps everything after the first month: unlimited participants, plan managers and invoices, two devices, reminders, backups, reports, and NDIS compliance notes. |

People who already paid keep full access. NDIS compliance notes organise a note into NDIS compliance sections. They do not guarantee compliance.

There is no 30-day trial. SMS alerts are not included.

**TODO:** create a Stripe Price for A$99.00 AUD (test mode first) and set `STRIPE_PRICE_99`. Do not charge `STRIPE_PRICE_TRACKER_FULL`. This change does not set Netlify env vars. On a test-mode secret key, checkout uses an inline price of 9900 cents. A live key is refused until `STRIPE_PRICE_99` exists.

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
