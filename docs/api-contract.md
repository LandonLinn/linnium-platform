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

The seven permissions are in `permissions` in
`packages/api-client/src/account/schemas.ts`, in the order of the "Roles and
permissions" table. Still to confirm: who may edit business details and
locations. The screens use `billing.manage` for now.

## Staff endpoints

| Method | Path | Request | Response | Who may call it |
|---|---|---|---|---|
| GET | `/staff/me` | | `staffMeSchema`: the person and their staff roles | Any staff role |

## Cognito setup these apps expect

- Customer app client: `USER_PASSWORD_AUTH` on, a client secret, "prevent user
  existence errors" on.
- Staff app client: authorization code grant, a client secret, scopes `openid
  email profile`, and Google Workspace as its only identity provider. Callback
  `<internal URL>/api/auth/callback`, sign-out `<internal URL>/sign-in`.
- Staff only get in once they are in one of the four groups, so a new Google
  account alone is refused.
- Refresh tokens last 30 days on both clients. If rotation is on, allow a grace
  period so requests made at the same moment do not sign someone out.
