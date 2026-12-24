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
| GET | `/locations` | | `locationsSchema` | Any role |
| GET | `/products` | | `productsSchema` | Any role |
| PATCH | `/products/emails` | `{ emailOnLaunch }` | the same | Any role, for themselves |
| GET | `/billing` | | `billingSchema` | `billing.view` |
| GET | `/invoices` | query `status`, `offset`, `limit` | `invoicesSchema`, newest first | `billing.view` |
| GET | `/team` | | `teamSchema` | Any role |
| GET | `/security` | | `securitySchema`. Other people's sessions and sign-ins only with `security.manage` | Any role |
| PATCH | `/security/rules` | any part of `securityRulesSchema` | `securityRulesSchema` | `security.manage` |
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

New accounts start with a 30 day sign-in and sign-out after 30 minutes without
activity. Owners, Admins and roles with `security.manage` can change both.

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
