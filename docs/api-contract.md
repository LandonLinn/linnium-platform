# Backend API contract

What the two frontends need from the backend. This becomes the spec for the
backend repo. Update it in the same PR as any screen that adds a call.

## How calls arrive

- The browser calls `/api/...` in its own app. That route adds
  `Authorization: Bearer <Cognito access token>` and calls
  `API_BASE_URL/...` with the same path, query and JSON body.
- Two app clients share one User Pool. Check the token's `client_id`: customer
  tokens may only call the account endpoints, and staff tokens only `/staff/*`.
- The backend enforces every permission. The frontends only hide what a role
  cannot use.
- Staff roles come from `cognito:groups` in the token: Owner, Marketing,
  Developer, Support. Account roles are
  stored per business: four built-in ones (owner, admin, billing, member) and
  any custom roles. `/me` returns the role's name and its permissions.

## Answers

- Success: JSON that matches the zod schema named below, in
  `packages/api-client/src`.
- Failure: a 4xx or 5xx status with `{ "error": { "code": "kebab-case" } }`.
- Always send `x-request-id`. Error screens show it for support.
- 401 means the session is over. 403 means the role cannot do this.
- Money is in whole US cents. Dates are ISO 8601 in UTC.

## Account endpoints

| Method | Path | Request | Response | Who may call it |
|---|---|---|---|---|
| GET | `/me` | | `meSchema`: the person, the server's clock, and their businesses with a role name and permissions in each | Any signed-in customer |

Every path below starts with `/businesses/:businessId`. Answer 404 when the
person is not in that business.

| Method | Path | Request | Response | Who may call it |
|---|---|---|---|---|
| GET | `/` | | `businessSchema` | Any role |
| PATCH | `/` | `BusinessChanges`: only what changed | `businessSchema` | `business.manage`. `billing.manage` alone may change the `billing` part only |
| PUT | `/logo` | `{ image }`, a PNG or SVG data URL | `businessSchema` | `business.manage` |
| GET | `/contacts` | | `contactsSchema`: active people who can manage the business or billing | Any role |
| POST | `/ownership-transfers` | `{ memberId }` | `{ expiresAt }` | `account.own` |
| POST | `/close` | `{ confirmName }` | `{ dataDeletedAt }` | `account.own` |
| GET | `/locations` | | `locationsSchema` | Any role |
| POST | `/locations` | `LocationInput` | `locationsSchema` | `business.manage` |
| PATCH | `/locations/:id` | any part of a location, including `isMain`, `status` and `products` | `locationsSchema` | `business.manage` |
| GET | `/products` | | `productsSchema`. `subscription` is null without `billing.view` | Any role |
| PATCH | `/products/emails` | `{ emailOnLaunch }` | the same | Any role, for themselves |
| GET | `/billing` | | `billingSchema` | `billing.view` |
| GET | `/subscriptions/:product/preview` | query `planId`, `interval` | `planPreviewSchema` | `billing.manage` |
| PATCH | `/subscriptions/:product` | `{ planId, interval }` | `billingSchema` | `billing.manage` |
| POST | `/subscriptions/:product/cancellation` | `{ reason }`, may be null | `billingSchema` with `endsAt` set | `billing.manage` |
| DELETE | `/subscriptions/:product/cancellation` | | `billingSchema` | `billing.manage` |
| POST | `/payment-methods/setup` | | `cardSetupSchema` | `billing.manage` |
| POST | `/payment-methods` | `{ token, use }`, use is `default` or `backup` | `billingSchema` | `billing.manage` |
| GET | `/invoices` | query `status`, `offset`, `limit` | `invoicesSchema`, newest first | `billing.view` |
| GET | `/invoices.pdf` | | One PDF with every invoice | `billing.view` |
| GET | `/invoices/:id` | | `invoiceDetailSchema` | `billing.view` |
| GET | `/invoices/:id/pdf` | | PDF with a `content-disposition` file name | `billing.view` |
| POST | `/invoices/:id/email` | | `{ sentTo }` | `billing.view` |
| POST | `/invoices/:id/pay` | | `billingSchema` | `billing.manage` |
| GET | `/team` | | `teamSchema` | `team.invite` or `team.roles` |
| POST | `/invites` | `{ emails, roleId, access }`, up to 20 emails | `teamSchema`. `already-invited` when one is on the team or invited | `team.invite` |
| POST | `/invites/:id/resend` | | `teamSchema` | `team.invite` |
| DELETE | `/invites/:id` | | `teamSchema` | `team.invite` |
| PATCH | `/members/:id` | `{ roleId?, access? }` | `teamSchema` | `team.roles` |
| DELETE | `/members/:id` | | `teamSchema` | `team.invite` |
| POST | `/members/:id/two-step-reminder` | | `{ sentTo }` | `team.invite` |
| POST | `/roles` | `{ name, description, permissions }` | `teamSchema`. `name-taken` when the name is in use | `team.roles` |
| PATCH | `/roles/:id` | the same | `teamSchema` | `team.roles`, custom roles only |
| DELETE | `/roles/:id` | | `teamSchema`, with its people and invites moved to Member | `team.roles`, custom roles only |
| GET | `/security` | | `securitySchema`. Other people's sessions and sign-ins only with `security.manage` | Any role |
| PATCH | `/security/rules` | any part of `securityRulesSchema`, plus `emailMissing` to email setup steps to people without two-step | `securityRulesSchema` | `security.manage` |
| DELETE | `/security/sessions/:id` | | `securitySchema` | Any role for their own. Other people's with `security.manage` |
| POST | `/security/sessions/sign-out-others` | | `securitySchema` | Same: everyone's with `security.manage`, otherwise only their own |
| GET | `/security/sign-ins.csv` | | CSV with a `content-disposition` file name | `security.manage` |
| GET | `/activity` | query `q`, `area`, `person` (email, or `linnium`), `product`, `days`, `limit`, `cursor` | `activitySchema`, newest first | Any role. Members only get their own events |
| GET | `/activity.csv` | same filters, no paging | CSV with a `content-disposition` file name | Same as `/activity` |
| GET | `/notifications` | | `notificationsSchema`: account alerts for this person | Any role |
| POST | `/notifications/read` | | `notificationsSchema`, all read | Any role |
| GET | `/search` | query `q` | `searchSchema`, limited to what the role can see | Any role |

The permissions are in `permissions` in
`packages/api-client/src/account/schemas.ts`, in the order of the "Roles and
permissions" table (confirmed Dec 24, 2026: as in Figma, so Admins cannot change
plans or payment methods). `business.manage` covers editing business details and
locations. Only Owner and Admin have it. It has no row in that table, and custom
roles cannot be given it.

Rules behind the writes:

- **Nobody gives more access than they have.** Applies to inviting, changing a
  member and creating or editing a role. The owner cannot be changed or removed.
  So an Admin cannot hand out the Billing role.
- **Ownership** goes to an admin and only once they accept, within 7 days. The
  old owner becomes an admin.
- **Closing** cancels everything, signs everyone out and deletes the data after
  30 days. The owner can undo it until then.
- **Canceling** keeps the product until the paid period ends, then the data for
  90 days.
- **Cards.** The browser sends card details straight to the payment processor
  and we only get a token. Saving a new default card also retries a past due
  invoice.
- **Past due.** Retry 3 and 7 days after the decline. Full use for 14 days, then
  staff can only view. `billing.pastDue` is set the whole time.
- **Logos** are PNG or SVG, at least 256px and up to 2 MB. Check again on the
  server and clean SVG files, since they can hold scripts.
- Every write adds an Activity event with who did it.

New accounts start with a 30 day sign-in and sign-out after 30 minutes without
activity. Owners, Admins and roles with `security.manage` can change both.

## Invites, before someone has a sign-in

Called by the account app's server, never by the browser. The token in the
address is the only proof, so make it long, random and single use, and limit how
often it can be tried.

| Method | Path | Request | Response |
|---|---|---|---|
| GET | `/invites/:token` | | `inviteSchema` in `src/invites.ts`. 404 when unknown, used or revoked |
| POST | `/invites/:token/accept` | the new person's access token | 2xx. Refuse when the token's email is not the invited one |
| POST | `/invites/:token/resend-request` | | 2xx. Emails whoever sent the invite |

Invites last 7 days. Resending makes a new link and starts the 7 days again.

A new person is created with Cognito `SignUp`, with `inviteToken` in
`ClientMetadata`. A **pre sign-up trigger** in the backend must check that the
token is open and belongs to that email, then confirm the user and mark the email
verified. It must refuse every sign-up without a valid token until "Create an
account" exists.

## Mock mode

With `API_MODE=mock` changes are kept in memory until the server restarts. Set a
`mock-scenario` cookie to see other states: `empty`, `past-due`, `error` (loads
fail), `save-error` (only saves fail) or `slow`. Invite pages: `/invite/sam` and
`/invite/expired`.

## Staff endpoints

| Method | Path | Request | Response | Who may call it |
|---|---|---|---|---|
| GET | `/staff/me` | | `staffMeSchema`: the person and their staff roles | Any staff role |

### Staff permissions

Decided Dec 24, 2026. The source is section 3 of `design-handoff-internal.md`.
From Phase 5, `/staff/me` also returns the person's permission keys, and screens
check those keys, never role names.

| Permission key | Allows | Owner | Support | Marketing | Developer |
|---|---|---|---|---|---|
| `clients.read` | See client records | Yes | Yes | Yes | Yes |
| `clients.billing.read` | See client billing and invoices | Yes | Yes | No | No |
| `clients.refund` | Refund or credit up to one invoice's total | Yes | Yes | No | No |
| `clients.refund.unlimited` | Refund or credit any amount, and approve larger requests | Yes | No | No | No |
| `clients.plan.change` | Change a client's plan | Yes | Yes | No | No |
| `clients.subscription.pause` | Pause or cancel a subscription | Yes | Yes | No | No |
| `clients.impersonate` | Log in as a client, read-only | Yes | Yes | No | No |
| `clients.impersonate.edit` | Allow edits during Log in as | Yes | No | No | No |
| `clients.password_reset` | Send a password reset email | Yes | Yes | No | No |
| `clients.preview_member` | Preview as member | Yes | Yes | No | No |
| `notes.write` | Add an internal note | Yes | Yes | Yes | Yes |
| `inbox.reply` | Reply to clients in the Inbox | Yes | Yes | No | No |
| `announcements.send` | Send announcements | Yes | Yes | Yes | No |
| `agents.build` | Build agents in their team space | Yes | Yes | Yes | Yes |
| `agents.publish` | Publish agents to everyone | Yes | No | No | No |
| `integrations.manage` | Connect integrations | Yes | No | No | Yes |
| `billing_rules.manage` | Change billing rules | Yes | No | No | No |
| `staff.manage` | Invite staff and change roles | Yes | No | No | No |
| `audit.read` | See the staff audit log | Yes | No | No | No |

The backend also enforces these rules:

- A Support refund or credit above one invoice's total becomes a request. It only
  happens after an Owner approves it.
- Log in as needs a reason every time, ends after 30 minutes, and shows on the
  client's Activity page. It is read-only unless an Owner allows edits for that
  session.
- Two-step sign-in is required for all staff. A sign-in from a new device emails
  the Owner.
- Every staff action goes to the staff audit log, kept for 2 years.

## Cognito setup these apps expect

- Customer app client: `USER_PASSWORD_AUTH` on, a client secret, "prevent user
  existence errors" on.
- Staff app client: authorization code grant, a client secret, scopes `openid
  email profile`, and Google Workspace as its only identity provider. Callback
  `<internal URL>/api/auth/callback`, sign-out `<internal URL>/sign-in`.
- Staff only get in once they are in one of the four groups, so a new Google
  account alone is refused.
- Refresh tokens last 30 days on the customer client and 12 hours on the staff
  client. If rotation is on, allow a grace
  period so requests made at the same moment do not sign someone out.
