# Admin Client View: what to build

Spec for the client record page on admin.linnium.com: the slide-out drawer, the full-screen expanded view, and every tab worth including. Written as a cross-product source of truth, not a Flexient-only screen, since the ADR already scopes this data as org-centric and shared across Flexient, account.linnium.com, and Admin. (Flexient was previously called Momentum.)

Full designed version: https://claude.ai/code/artifact/abb70f4f-e826-4f18-8095-1907a6354d11

## Two views, one record

The drawer and the full-screen modal should show the same underlying tabs. The difference is depth, not content.

**Slide-out drawer** (use for scanning a list, quick status checks)
- Opens over the list, list stays visible behind it
- Shows Overview plus a condensed Billing snapshot (status, next invoice, balance), so most support questions never need the full view
- Tabs kept short along the top: Overview, Billing, Notes
- Closes on click-outside or Esc, keeps your place in the list

**Full-screen modal** (use for support handoffs, billing edits, investigations)
- Minimal padding, background dimmed but visible
- Tabs move to a left rail, every tab from the full list is available
- Gets its own URL (e.g. `/clients/:id`) so a teammate can be sent straight to it
- Sticky header keeps name, status badge, and quick actions visible while scrolling a tab

## One record, several products

Since this is meant to outlive Flexient, the record this page renders should be the organization, not a Flexient subscription. Organizations are already the scoping unit across the stack (`organization_id` on every table), and Admin, account.linnium.com, and Flexient already read the same RDS instance. A client record here is really one organization, with a list of product subscriptions underneath it (Flexient today, Pulse, Combine, Edge later), each with its own plan, price, and status. Overview should treat products as a list, not a single field, even while Flexient is the only one that exists.

Worth confirming before building: leads live in a separate CRM-style table from paying accounts today, kept apart on purpose. Decide whether this Client View is accounts only, or whether a lead in trial or early access should open the same view in a lighter state.

## Tabs and what goes in each

Overview and Billing are the two already scoped. The fuller set, roughly in the order a support rep would reach for them:

**1. Overview.** Account status badge, business name and DBA, primary contact (name, email, phone, role), billing address, products and plans as a list, billing cycle and price per product, next renewal date, location count, customer since, org/account ID (copyable), assigned CSM or account owner, internal tags (VIP, at risk, beta).

**2. Billing & Invoices.** Invoice list (date, amount, invoice number) with status: paid, sent/pending, failed/past due, voided/refunded. PDF download per invoice. Payment methods on file (brand, last 4, default). Stripe Connect onboarding and payout status. Dunning info (retry count, next retry date). Chargebacks and disputes. Credits, discounts, coupons applied. LTV and MRR contribution.

**3. Subscription History.** A timeline: upgrades and downgrades with dates, add-ons activated or removed, who made each change (client vs. staff), trial start/end and conversion outcome, cancellation reason and effective date, reactivation history.

**4. Locations.** Only matters once an org has more than one, but Enterprise clients will live here: list of locations under the org, address per location, status per location, member/roster count per location, local contact.

**5. Account & Access.** Staff users (name, email, role), last login per user, MFA status, "log in as" for support (with an audit trail), password reset trigger.

**6. Communication Log.** Emails sent (billing receipts, dunning, etc.), SMS/in-app messages, support ticket threads, internal staff notes (timestamped, attributed).

**7. Documents.** Signed agreements/MSAs, custom pricing terms, tax documents (W-9, etc.), general uploaded files.

**8. Risk & Health.** The tab that exists because Flexient's whole pitch is no billing surprises, so staff should catch one before the client does: chargeback/dispute flags, delinquency status, collections queue status, product usage/engagement score, feature adoption signals.

**9. Activity Log.** Full change history, chronological, with the actor (staff or client) on each change, filterable by change type.

## Quick actions

Available from the drawer's header and the full view's sticky header alike: log in as client, send password reset, issue a refund, pause subscription, cancel subscription, upgrade/downgrade plan, add internal note, preview member-facing invoice, copy account ID/share link.

## Worth deciding before building

- **Leads vs. accounts:** does this view ever show a pre-paying lead, or is it strictly for organizations with an account row?
- **Per-product fields:** Flexient's Overview fields are set. Pulse, Combine, and Edge may need their own product-specific block once they exist, without forcing every org to show empty sections.
- **Role permissions:** "log in as" and refund actions probably shouldn't be available to every internal role. Worth mapping against the Owner/Marketing/Developer/Support roles already planned for Admin.
- **"Preview as member":** since billing is invisible-to-member by design, a staff-facing preview of what the gym's members actually see on an invoice or email is a small build now and a much bigger one to retrofit later.
