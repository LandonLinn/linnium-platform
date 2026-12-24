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
  Developer, Support. Account roles (`owner`, `admin`, `billing`, `member`) are
  stored per business.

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
| GET | `/me` | | `meSchema`: the person and their businesses, with a role in each | Any signed-in customer |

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
