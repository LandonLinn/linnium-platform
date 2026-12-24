# Open items

Things to come back to. Delete a line when it is done.

## Pricing (Landon, once tools and backend costs are known)

- [ ] **What staff cost.** Do plans limit staff, charge per person, or neither?
      Until then nothing in the app mentions it. Set `staffPricing` in
      `packages/config/src/app-config.ts` to the sentence to show, and it appears
      under the Team member list. The invite dialog follows the same setting.
- [ ] **Final plan prices.** Free $0, Base $79, Pro $200 and Scale from $240 per
      location are placeholders in the same file (`repyxPlans`).
- [ ] **Yearly discount.** Yearly billing never includes free months. It may get
      a discount. Set `yearlyDiscountPercent` in the same file and the Change
      plan dialog shows it. While it is empty, yearly is 12 times monthly.
- [ ] **Pricing sentences.** `apps/account/lib/plan-copy.ts` holds the lines
      written for per-location pricing. Left as they are until prices are final.

## Pages and links that do not exist yet

Buttons to these are hidden. To show one of the first three, fill in its address
in `apps/account/lib/links.ts`.

| Page | What it is for | Where the button goes |
|---|---|---|
| System status | Public page that says if Linnium and Repyx are working, with past problems | Products header, Help menu, page footer, every "couldn't load" message |
| What's new | List of product updates, newest first | Help menu, "All updates" on the Products page |
| About roles | Help article on what Owner, Admin, Billing, Member and custom roles can do | Team page when you are the only member |
| Notification settings | Choose which account alerts arrive in the app and by email: card expiring, new device, invites, invoices, product news | Notifications menu, profile menu |
| Export your data | Owner asks for a copy of the business's data, then gets a download link. The Close account dialog tells people to export first, so this is needed before launch | Repyx card on Products |
| Add a business | Create a second business under the same sign-in | Business switcher |
| Browse add-ons | Paid extras for Repyx, with prices | Repyx plan on Billing |
| Get product updates | Sign up for news about new Linnium products. Products already has an "Email me when a new product launches" switch, so this may not need a page | "More products" card on Overview |

## Sign-in pages that need a design

These open a placeholder page today.

| Page | Address | What it is for |
|---|---|---|
| Email me a sign-in link | `/sign-in/link` | Sign in without a password. Cognito sends a one-time code, not a link, so the wording may change |
| Create an account | `/create-account` | A new business signs up |
| Forgot password | `/forgot-password` | Ask for a reset code by email, then choose a new password |

## Before Phase 5 (internal.linnium.com)

- [ ] Which staff roles can edit a client's details. LA-13 says staff can, but the
      permission table has no row for it. Suggested: Owner and Support.
