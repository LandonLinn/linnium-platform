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

Buttons to these are hidden. System status, What's new, About roles, Export your
data and Your sign-in settings appear once their address is filled in in
`apps/account/lib/links.ts`.

| Page | What it is for | Where the button goes |
|---|---|---|
| System status | Public page that says if Linnium and Repyx are working, with past problems | Products header, Help menu, page footer, every "couldn't load" message |
| What's new | List of product updates, newest first | Help menu, "All updates" on the Products page |
| About roles | Help article on what Owner, Admin, Billing, Member and custom roles can do | Team page when you are the only member |
| Your sign-in settings | Where each person changes their own email and password, sets up or turns off two-step, adds a passkey and sees backup codes. Needed before launch, because "Require two-step" has nowhere to send people yet | "Your sign-in" on Security, "Set up two-step" on the member Overview, the welcome banner |
| Notification settings | Choose which account alerts arrive in the app and by email: card expiring, new device, invites, invoices, product news | Notifications menu, profile menu |
| Export your data | Owner asks for a copy of the business's data, then gets a download link. Business details tells people to export before they close the account, so this is needed before launch | Repyx card on Products, Close account dialog |
| Add a business | Create a second business under the same sign-in | Business switcher |
| Browse add-ons | Paid extras for Repyx, with prices | Repyx plan on Billing |
| Get product updates | Sign up for news about new Linnium products. For now the button on a member's Overview opens the "Email me when a new product launches" switch on Products | "More products" card on Overview |

## Invite and card setup

- [ ] **Card entry.** Real card fields need the payment processor's browser
      library (Stripe: `@stripe/stripe-js` and `@stripe/react-stripe-js`), which
      is not on the approved list. Until it is approved the card dialogs only work
      in mock mode.
- [ ] **Two-step setup after an invite.** Figma has the choice of passkey, app or
      text message, but no screens after it. With real sign-ins that step is
      skipped. In mock mode it shows, and "Set up" just moves on.
- [ ] **Continue with Google on an invite.** Needs Google as an identity provider
      on the customer app client. Shows in mock mode only.

## Sign-in pages that need a design

These open a placeholder page today.

| Page | Address | What it is for |
|---|---|---|
| Email me a sign-in link | `/sign-in/link` | Sign in without a password. Cognito sends a one-time code, not a link, so the wording may change |
| Create an account | `/create-account` | A new business signs up |
| Forgot password | `/forgot-password` | Ask for a reset code by email, then choose a new password |

## Screens built without a design

Made from the closest Figma pattern. Every line of new wording is marked
`TODO(copy)` in the code.

- Dialogs: edit business profile, billing and tax, and region; edit location;
  change a member's role and product access; edit and duplicate a role; delete a
  role; sign out all other sessions; add a first or backup card.
- States: a canceled plan that still runs ("Ends", "Keep Repyx"), a saved backup
  card, an archived location, a downgrade credit, a missing invoice, a used
  invite link, joining while already signed in.
- Error text in forms, the password strength words, the cancel reasons, and the
  toasts after most saves.
- "Invite resent" has no Undo, since the email has already gone out. Revoke does
  that job.
- Remove a teammate says "they" for everyone. Figma says "she".

## Before Phase 5 (internal.linnium.com)

- [ ] Which staff roles can edit a client's details. LA-13 says staff can, but the
      permission table has no row for it. Suggested: Owner and Support.
