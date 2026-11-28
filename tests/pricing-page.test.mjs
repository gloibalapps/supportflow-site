// Pricing page copy, layout, and GST wording only.
// Does not call checkout, Stripe, or Netlify.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../pricing.html", import.meta.url), "utf8");

test("pricing page states the free tier and the A$99 full licence", () => {
  assert.match(html, /<h1>SupportFlow pricing<\/h1>/);
  assert.match(html, /<title>SupportFlow pricing: Free, or Full A\$99<\/title>/);
  assert.match(html, /Full is A\$99, paid once/);
  assert.match(html, /NDIS compliance notes/);
  assert.doesNotMatch(html, /A\$129|A\$79|was A\$|Tidy up|Basic|Premium/);
  assert.match(html, /Free forever/);
  assert.match(html, /1 participant/);
  assert.match(html, /1 plan manager/);
  assert.match(html, /4 invoices each calendar month/);
  assert.match(html, /Locked until Full/);
  assert.doesNotMatch(html, /5 invoice credits|for 30 days|Get Basic|Get Premium/);
  assert.match(html, /Unlock everything for A\$99/);
  assert.match(html, /Start free/);
  assert.match(html, /href="\/app\?buy=1"/);
  assert.doesNotMatch(html, /&mdash;|&ndash;|—|–/);
});

test("pricing cards match and GST is shown once beside the full price", () => {
  assert.match(html, /class="plan-grid"/);
  assert.equal((html.match(/class="p plan-card/g) || []).length, 2);
  assert.match(html, /A\$0 <small class="inc">forever<\/small>/);
  assert.match(html, /A\$99 <small class="inc">inc GST<\/small>/);
  assert.equal((html.match(/All prices include GST/g) || []).length, 1);
  assert.match(html, /"valueAddedTaxIncluded": true/);
  const cards = [...html.matchAll(/<section class="p plan-card[\s\S]*?<\/section>/g)].map((m) => m[0]);
  assert.equal(cards.length, 2);
  for (const card of cards) {
    assert.match(card, /class="tag"/);
    assert.match(card, /class="price big"/);
    assert.match(card, /class="inc"/);
    assert.match(card, /class="once"/);
    assert.match(card, /class="btn"/);
    assert.match(card, /class="incl"/);
  }
});

test("full includes the old Premium set, and the refund note stays", () => {
  assert.match(html, /Encrypted backups to Google Drive or OneDrive/);
  assert.match(html, /Overdue payment reminders/);
  assert.match(html, /Tax and expense reports/);
  assert.match(html, /NDIS compliance notes/);
  assert.match(html, /Two devices/);
  assert.match(html, /already paid keep full access/);
  assert.match(html, /do not guarantee compliance/);
  assert.match(html, /Restore licence/);
  assert.match(html, /Google account you sign in with/);
  assert.match(html, /30 days of purchase/);
  assert.match(html, /Australian Consumer Law/);
  assert.match(html, /not affiliated with or endorsed by the NDIA or NDIS/);
  assert.match(html, /not tax or legal advice/);
  const fine = html.match(/<div class="fine">([\s\S]*?)<\/div>/)[1];
  assert.doesNotMatch(fine, /A\$99|A\$79|A\$129|A\$29|A\$4\.99/);
});
