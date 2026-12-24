# CLAUDE.md: linnium-platform

The signed-in Linnium apps, in one Turborepo:

- `apps/account`: account.linnium.com, where gym owners manage their Linnium account, products, billing and team.
- `apps/internal`: internal.linnium.com, the staff console (Linnium Headquarters, "HQ").

This file is how to work in the repo. The screen-by-screen specs are in `docs/design-handoff-account.md` and `docs/design-handoff-internal.md`. Read this file and the handoff doc for the app you are touching before writing code.

## Ground rules

1. Figma is the source of truth for layout, spacing, color, type and copy. Read it with the Figma MCP (`get_design_context`, `get_screenshot`, `get_variable_defs`), never from memory.
   - account.linnium.com: https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium (file key `agVirjlYU3Y7jJsSn48EzV`)
   - internal.linnium.com: https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium (file key `cUs946nXmyauInNGK8ZTHO`)
   - Screen node IDs and direct links are in the two handoff docs.
2. Locked decisions live in `docs/linnium-adr.md`. The ones that govern this repo: F-05 (this repo), A-02, A-07 to A-11, D-07, AC-01 to AC-10, LA-01 to LA-18, I-02, I-03, I-06, I-07, I-10, W-13, W-14, F-01 to F-04. If something here seems to conflict with the ADR, stop and ask.
3. HQ feature specs are in `docs/specs/` (`admin-nav-spec.md`, `admin-client-view-spec.md`, `admin-support-workspace-spec.md`, `admin-ai-center-spec.md`). They were written in September 2026, so read "admin.linnium.com" as internal.linnium.com and "Flexient", "Pulse", "Combine" and "Edge" as Repyx and future products. Figma wins over a spec when they disagree, because the designs are newer. Note the difference in the PR.
4. Build one phase at a time (see "Build phases"). Finish a phase's "done when" list before starting the next. One pull request per phase.
5. Ask before adding any dependency that is not on the approved list below.
6. Never invent copy, numbers, prices, legal text or business rules. If Figma has no text for something, leave a clearly marked `TODO(copy)` and list it in the PR description.
7. This repo has no database and no business logic. Billing, permissions and every write live in the backend API, which is a separate repo and not built yet (A-02, AC-09). The frontends are thin.

## Repo layout

```
apps/
  account/       account.linnium.com   Next.js, deploys to Vercel
  internal/      internal.linnium.com  Next.js, Docker image for ECS Fargate
packages/
  tokens/        Linnium colors, type, spacing and radius as Tailwind v4 @theme CSS
  ui/            shared components (shadcn based, AC-02), named after the Figma components
  auth/          Cognito sign-in, session cookies, role checks
  api-client/    typed calls to the backend API, zod schemas, and mock fixtures
  config/        shared tsconfig, ESLint, Prettier, and app-config (URLs, placeholder prices)
docs/
  linnium-adr.md
  design-handoff-account.md
  design-handoff-internal.md
  specs/         HQ specs from the Linnium Claude project
```

Rules for the layout:
- An app may import any package. A package never imports an app.
- `apps/account` and `apps/internal` never import from each other. Anything both need goes in a package.
- Put something in `packages/ui` only when both apps use it, or the Figma component exists in both files. App-only pieces stay in the app's `components/` folder.
- account.getrepyx.com is not in this repo. It lives in the Repyx repos (AC-09). Do not add Repyx branding here beyond the Repyx product card and brand mark that already appear in the Linnium designs.

## Stack (locked)

- pnpm workspaces plus Turborepo. Node 22 LTS. pnpm is pinned in `packageManager` in the root `package.json`
- Next.js 15, App Router, TypeScript in strict mode
- Tailwind CSS v4 with tokens in `@theme` from `packages/tokens` (F-01). No hard-coded hex values or one-off pixel values in components
- shadcn/ui components, restyled to match Figma, plus TanStack Query for data fetching (AC-02)
- Fonts through `next/font`, self-hosted at build:
  - Geist Regular, Medium and SemiBold for every dashboard screen (the Account and HQ text styles)
  - Geist Mono only for numbers, codes, IDs and URLs
  - Instrument Serif only on the sign-in screens, which were carried over from the Linnium Site file
- The Linnium logo and Holding icon ship as SVG from the Figma components. Godber is licensed for the wordmark only. Never load it as a font
- Lucide React for icons. Icons sit on their own, never inside a colored square, except status icons
- Auth: AWS Cognito (A-07). Customers and staff share one User Pool. account.linnium.com has its own app client. Staff sign in through the staff app client and are placed in Cognito groups Owner, Marketing, Developer and Support (LA-05)
- Sentry for frontend errors in both apps. Dependabot for dependencies (A-08, A-10)
- PostHog in account.linnium.com only, and only after analytics consent (A-09, AC-07). See "Consent" below
- Cloudflare Turnstile on the account.linnium.com sign-in and invite forms, verified server-side (I-06). Not in internal, where the VPN is the gate

### Approved dependencies

Root and tooling: `turbo`, `typescript`, `eslint`, `eslint-config-next`, `prettier`, `prettier-plugin-tailwindcss`, `@types/node`, `@types/react`, `@types/react-dom`.

Both apps: `next`, `react`, `react-dom`, `tailwindcss`, `@tailwindcss/postcss`, `lucide-react`, `@tanstack/react-query`, `zod`, `@sentry/nextjs`.

`packages/ui`: what the shadcn CLI installs for the components we use: Radix primitives (the `radix-ui` package or individual `@radix-ui/react-*` packages, whichever the current CLI installs), `class-variance-authority`, `clsx`, `tailwind-merge`. Use the Radix toast primitive for toasts, not an extra toast library.

`packages/auth`: `@aws-sdk/client-cognito-identity-provider`, `aws-jwt-verify`.

`apps/account` only: `posthog-js`.

`apps/internal` only: `@tanstack/react-table` (tables, matching the shadcn data table), `recharts` (charts, matching shadcn charts).

Ask first before anything else. Likely asks, with the default if the answer is no:
- drag and drop for the Sales pipeline board: default is keyboard-accessible "Move to stage" menus with no drag
- a date library: default is `Intl.DateTimeFormat` and plain `Date`
- AWS Amplify: no. Use the two auth packages above

No animation library, no state library beyond TanStack Query and React state, no Storybook (use the `/dev/ui` page described in Phase 1).

## Commands

```
pnpm dev                          # both apps (account on :3000, internal on :3001)
pnpm dev --filter=account         # one app
pnpm build                        # must pass with zero type errors
pnpm lint
pnpm typecheck
pnpm check:copy                   # fails on em dashes and banned phrases
```

Add `check:copy` in Phase 0 as a small Node script in `packages/config`, run over `apps/*/app`, `apps/*/components` and `packages/ui`:
- Fail on the em dash character (U+2014).
- Fail on these phrases, case-insensitive: "seamless", "effortless", "unlock", "supercharge", "elevate", "empower", "game-changer", "cutting-edge", "world-class", "in one place", "Welcome back", ", not just", "isn't just".

## How data flows

```
browser (TanStack Query)
  -> Next.js route handler in the same app: app/api/[...path]/route.ts
     (reads the session cookie, attaches the Cognito access token)
  -> backend API (API_BASE_URL)
```

- Tokens never reach browser JavaScript. They live in httpOnly, Secure, SameSite=Lax cookies set by `packages/auth`.
- `packages/api-client` holds one typed function per endpoint and a zod schema per response. Screens call these through TanStack Query hooks. No `fetch` calls scattered in components.
- The backend is not built yet. When `API_MODE=mock`, the route handler answers from fixtures in `packages/api-client/fixtures/` instead of calling the API. Fixtures use the sample data in Figma (Northside Fitness in account; Northside Fitness, Iron Temple and Peak Climbing Co. in HQ). Every screen must work in mock mode. Switching to `API_MODE=live` must need no screen changes.
- Write down every endpoint the screens need in `docs/api-contract.md` as you go (method, path, request, response schema, which roles may call it). That file becomes the spec for the backend repo.

## Auth and roles

- account.linnium.com: customers sign in with email and password, then two-step if it is on (Cognito `SOFTWARE_TOKEN_MFA`). "Keep me signed in on this device" controls whether the refresh token cookie is persistent or session-only. The server route calls Cognito with the AWS SDK. Account roles are Owner, Admin, Billing and Member. The role comes from the backend per business, since one person can belong to several businesses (the business switcher).
- The customer sign-in screen also shows "Email me a sign-in link" and "Create an account". Neither flow is designed yet. Build them as visible links to `TODO` pages and list them in the PR. Cognito's passwordless option sends a one-time code, not a link, so that wording may change.
- internal.linnium.com: staff enter a work email and press "Continue with SSO", which goes through Cognito managed login with the staff app client and Google Workspace as the federated identity provider (decided Dec 23, 2026). Staff roles come from the Cognito groups in the ID token. What each staff role can do is in `docs/design-handoff-internal.md` section 3. Components check permission keys with `can()`, never role names.
- The sign-in screens have a Customer / Employee switch. Selecting the other tab navigates to the other domain's sign-in page (W-14). It is a link, not shared state.
- Until the Cognito pool exists, `AUTH_MODE=mock` gives a sign-in that accepts any email and lets you pick a role. It must be impossible to turn on in production: fail the build if `AUTH_MODE=mock` and `VERCEL_ENV=production` or `NODE_ENV=production` with `DEPLOY_TARGET=ecs`.
- Middleware protects every route except sign-in, invite and health check pages. Expired sessions refresh silently with the refresh token, then fall back to sign-in with a return URL.
- Hiding a button is not security. The UI hides actions a role cannot use, but the backend API enforces every permission. This matters most for HQ staff powers: log in as client, refunds, plan changes, pause and cancel (LA-13). Never ship a staff action that only checks the role in the frontend.

## Visual rules (W-13)

- Labels and eyebrows are sentence case in Geist, never all-caps mono
- No glass panels, glows, gradients or decorative blurs
- No colored squares behind icons, except status icons (success, warning, error, info)
- No em dashes anywhere in copy. No "X, not Y" phrasing and no AI filler words
- Light dashboards with a dark sidebar or rail. Sign-in screens stay dark. No dark mode toggle
- Spacing uses the 4 px scale (4, 8, 12, 16, 20, 24, 32, 40). Radius uses 6, 8, 10 and 14

## Accessibility (WCAG 2.1 AA, required)

- Text contrast of at least 4.5:1, or 3:1 for text 18 px and up or 14 px bold and up. The Figma screens were checked and pass, so match their colors exactly
- Visible focus ring on every interactive element: `Focus/Ring` `#0B8A75` on light surfaces, Tech Teal `#2FE6C8` on the dark sidebar, rail and sign-in screens
- Full keyboard support for menus, dialogs, sheets, drawers, toasts and tables:
  - Esc closes the top layer
  - focus is trapped in dialogs, sheets and drawers and returns to the trigger when they close
  - tables and lists are navigable without a mouse
- Tap targets of at least 44 px on mobile
- Respect `prefers-reduced-motion`. Nothing depends on motion to make sense
- Semantic landmarks, one `h1` per page, headings in order
- Form fields have visible labels. Errors show an icon and words as well as color and are announced with `aria-live`
- Status badges never rely on color alone. They always include the word
- HQ has an accessibility board in Figma (`72:5`) with hover, pressed, focus and disabled looks for every control. Build to it

## Consent

account.linnium.com has no cookie banner of its own. It reads the consent cookie that linnium.com writes. PostHog loads only when that cookie says analytics is allowed. If the cookie is missing, PostHog does not load.

The cookie (linnium-site writes it, this repo only reads it):
- Name: `linnium_consent`
- Value: URL-encoded JSON, `{"v":1,"analytics":true,"marketing":false,"ts":"2026-12-23T00:00:00Z"}`
- Attributes: `Domain=.linnium.com; Path=/; Max-Age=31536000; SameSite=Lax; Secure`. Not httpOnly, since both sites read it in the browser
- Parse it with zod in `packages/config`. A missing, unreadable or unknown-version cookie means no analytics
- In local dev there is no `.linnium.com` cookie, so PostHog stays off unless `NEXT_PUBLIC_POSTHOG_DEV_CONSENT=true`

## Environment

Each app has its own `.env.example`. Copy it to `.env.local`. Never commit secrets. Landon sets production values in Vercel (account) and in AWS Secrets Manager for the ECS task (internal).

`apps/account/.env.example`:

```
NEXT_PUBLIC_SITE_URL=https://linnium.com
NEXT_PUBLIC_ACCOUNT_URL=https://account.linnium.com
NEXT_PUBLIC_INTERNAL_URL=https://internal.linnium.com
NEXT_PUBLIC_REPYX_APP_URL=https://app.getrepyx.com
NEXT_PUBLIC_HELP_URL=https://help.linnium.com
API_BASE_URL=
API_MODE=mock
AUTH_MODE=mock
COGNITO_REGION=us-east-1
COGNITO_USER_POOL_ID=
COGNITO_CLIENT_ID=
COGNITO_CLIENT_SECRET=
SESSION_SECRET=
NEXT_PUBLIC_TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=
NEXT_PUBLIC_POSTHOG_KEY=
NEXT_PUBLIC_POSTHOG_HOST=
NEXT_PUBLIC_POSTHOG_DEV_CONSENT=false
NEXT_PUBLIC_SENTRY_DSN=
SENTRY_AUTH_TOKEN=
```

`apps/internal/.env.example`:

```
NEXT_PUBLIC_SITE_URL=https://linnium.com
NEXT_PUBLIC_ACCOUNT_URL=https://account.linnium.com
NEXT_PUBLIC_INTERNAL_URL=https://internal.linnium.com
NEXT_PUBLIC_REPYX_APP_URL=https://app.getrepyx.com
API_BASE_URL=
API_MODE=mock
AUTH_MODE=mock
DEPLOY_TARGET=ecs
COGNITO_REGION=us-east-1
COGNITO_USER_POOL_ID=
COGNITO_STAFF_CLIENT_ID=
COGNITO_STAFF_CLIENT_SECRET=
COGNITO_DOMAIN=
SESSION_SECRET=
NEXT_PUBLIC_SENTRY_DSN=
SENTRY_AUTH_TOKEN=
```

Every external URL comes from these variables. Never hard-code a domain. The Repyx domains are temporary (C-13).

## Plans and billing placeholders (decided Dec 23, 2026)

Plan prices and billing rules are placeholders in `packages/config/src/app-config.ts` (AC-10). Read them from there for display. The backend owns the real values once it exists.

Repyx plans follow the Repyx site (ADR FLE-02). Prices are per location, per month, and provisional:

| Plan | Price | Notes |
|---|---|---|
| Free | $0 | One location |
| Base | $79 per location | |
| Pro | $200 per location | |
| Scale | from $240 per location | 4 or more locations |

- Trial length: 14 days (placeholder).
- The account.linnium and HQ Figma files still show an older lineup (Starter $199, Studio $249 with 3 locations included, Multi-site $399, flat prices). Keep those layouts but swap in the plans above. Fixtures put Northside Fitness on Base with 2 locations, $158 a month, which matches account.getrepyx.com.
- Copy that only works with the old lineup ("Your Studio plan includes 3 locations", "the next one is free", "Studio includes unlimited staff") must be rewritten for per-location pricing. Write the closest plain version, mark it `TODO(copy)` and list it in the PR for Landon to review.

## Deploys

- **account (Vercel, I-05, AC-01):** one Vercel project with Root Directory `apps/account`. Use `npx turbo-ignore` as the Ignored Build Step so it only builds when `apps/account` or a package it uses changes. Preview deploys on every PR.
- **internal (ECS Fargate, LA-01, LA-08, I-10):** `apps/internal` uses Next.js `output: "standalone"`. The Dockerfile runs `turbo prune internal --docker` so the image only contains what internal needs. AWS CodePipeline (V2, with a file path filter on `apps/internal/**` and `packages/**`) runs CodeBuild, pushes to ECR and updates the ECS service. Add a `/api/health` route for the load balancer. Write the Dockerfile and a `buildspec.yml` in this repo. Landon creates the AWS resources.
- PR checks: a GitHub Actions workflow runs `lint`, `typecheck`, `check:copy` and `build` with Turborepo caching.

## Build phases

Each phase is one PR. Detailed "done when" lists for each screen are in the handoff docs.

0. **Setup:**
   - pnpm workspace, Turborepo, both Next.js apps, the five packages
   - strict TypeScript, ESLint, Prettier, `check:copy`, `.env.example` files
   - Sentry in both apps, Dependabot, the GitHub Actions PR check
   - account Vercel preview deploy; internal Dockerfile builds locally and serves `/api/health`
   - copy `docs/linnium-adr.md` and `docs/specs/` in (Landon provides the files)
1. **Tokens and shared UI:**
   - `packages/tokens` from the two handoff docs, with fonts
   - `packages/ui`: Button, Badge, Avatar, Input, Select, Checkbox, Switch or Toggle, Chip, Tooltip, Toast, Alert, Note, Card header, Key value row, Dialog header and footer, Sheet, Empty state, Error state, Skeleton, Table row, Stat tile
   - a `/dev/ui` page in each app (dev only) showing every component in every state, to compare against Figma
2. **Auth and data layer:**
   - `packages/auth` with mock mode and the Cognito flows, middleware, session refresh, sign-out
   - sign-in screens: customer in account, employee in internal, desktop and mobile, with the Customer / Employee switch
   - `packages/api-client` with the BFF route handler, mock mode, fixtures and `docs/api-contract.md`
3. **account: shell and core pages:** sidebar, top bar, product switcher, the five top bar menus, mobile top bar, org bar and tab bar, then Overview, Products, Billing, Team, Security, Activity, Business details and Locations on desktop and mobile.
4. **account: flows and states:** every dialog and confirm, invoice detail and PDF download, accept invite, Member, Billing and Admin role views, payment failed and past due, empty, loading and error states, toasts.
5. **internal: shell, Dashboard and Clients:** main rail, secondary nav, top bar, the four popups, Dashboard, Workspaces, Clients list, quick look drawer, full client record with all nine tabs, and the states board.
6. **internal: Inbox and workspaces:** Communication (Inbox, Announcements, Automated emails, Templates, Delivery), Sales, Support, Marketing and HR workspaces.
7. **internal: AI Center, Settings and mobile:** the six AI Center screens, the five Settings screens, and the four mobile emergency screens.
8. **Deploy and QA:**
   - internal Dockerfile, `buildspec.yml` and a deploy README for the ECS pipeline
   - accessibility audit of both apps (keyboard pass, screen reader spot check, axe with zero serious issues)
   - side-by-side check of every screen against its Figma screenshot at 1440 and 390 px (account) and 1440 px (internal)

## Working style

- Small commits with clear messages. PR descriptions list what was built, the Figma nodes used, endpoints added to `docs/api-contract.md`, and any `TODO(copy)` or open questions
- Components are token-driven and match the Figma component names (listed in the handoff docs)
- Pages are server components by default. Use client components for interactivity and TanStack Query
- Plain, direct UI copy that matches Figma exactly
