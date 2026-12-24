# internal.linnium.com design handoff

Figma file: internal.linnium, key `cUs946nXmyauInNGK8ZTHO`.
Open the file: https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium

Every node link below opens that screen directly. With the Figma MCP, pass the file key and the node ID (for example `8:2`).

Pages in the file:
- Foundations `3:2`
- Components `3:3`: every component listed in section 4
- Screens · Desktop `0:1`: 1440 px wide, grouped in Figma sections with a title and a one-line description. Read the description: several state the route and the rule behind the screen
- Screens · Mobile `76:2`: 390 px, emergencies only

HQ is a desktop tool. Build for 1280 px and up first, check 1440. Below 1024 px, show the mobile emergency screens (section 1.8) and a short note that the full console needs a desktop. Do not try to squeeze every desktop screen onto a phone.

The section titles and descriptions on the canvas are designer notes. Do not build them.

Sample data: clients Northside Fitness, Iron Temple and Peak Climbing Co. (a 14-day Repyx trial with an urgent ticket). The staff user is Landon. Use the same data in mock fixtures. Peak Climbing has its own full set of client record screens so the trial case is covered.

Plan names in this file are out of date where they say Studio ("Studio includes 3" locations) or Starter. Use the Repyx site lineup (Free, Base $79, Pro $200, Scale from $240, all per location per month), as set out in CLAUDE.md under "Plans and billing placeholders". MRR, forecast and invoice figures in fixtures should be worked out from those prices.

Related specs in `docs/specs/`: `admin-nav-spec.md`, `admin-client-view-spec.md`, `admin-support-workspace-spec.md`, `admin-ai-center-spec.md`. Figma is newer and wins where they differ.

## 1. Screens and routes

Routes live in `apps/internal/app/`. Every signed-in page shares the shell: main rail on the far left, a secondary nav when inside a section that has one, then the top bar and content.

Main rail order: Dashboard, Workspaces, Clients, Inbox (the Communication section, labeled "Inbox" in the rail), AI Center, Settings.

### 1.1 Sign-in, Dashboard and Workspaces

| Route | Screen | Notes |
|---|---|---|
| `/sign-in` | Employee sign-in, from the account file: desktop [`67:85`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=67-85), mobile [`67:230`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=67-230) | Work email plus "Continue with SSO". "Customer" tab links to `NEXT_PUBLIC_ACCOUNT_URL/sign-in` |
| `/` | Dashboard [`8:2`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=8-2) | Loading state [`61:3284`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=61-3284) |
| `/workspaces` | Workspaces [`11:295`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=11-295) | Grid of the workspaces the staff member can open |

### 1.2 Clients

| Route | Screen | Notes |
|---|---|---|
| `/clients` | Clients list [`20:2548`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=20-2548) | One row per organization with its products listed under it |
| `/clients?open=[orgId]` | Quick look drawer [`21:2811`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=21-2811) | Slide-out over the list. Esc or click outside closes |
| `/clients/[orgId]` | Overview [`22:3078`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=22-3078) | Full record. Header stays put while a tab scrolls. Tabs in a left rail |
| `/clients/[orgId]/billing` | Billing and invoices [`26:738`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=26-738) | Member billing shown separately and never stops |
| `/clients/[orgId]/risk` | Risk and health [`26:1520`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=26-1520) | |
| `/clients/[orgId]/subscriptions` | Subscription history [`29:5`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=29-5) | Each change shows who made it: client, staff or system |
| `/clients/[orgId]/locations` | Locations [`29:968`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=29-968) | |
| `/clients/[orgId]/access` | Account and access [`30:5`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=30-5) | Includes every time staff opened the account |
| `/clients/[orgId]/communication` | Communication [`30:1008`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=30-1008) | Linnium to client only. Gym to member messages live in Repyx |
| `/clients/[orgId]/documents` | Documents [`31:443`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=31-443) | Invoices live under Billing, not here |
| `/clients/[orgId]/activity` | Activity log [`31:1330`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=31-1330) | Kept 2 years. The client sees their own copy on account.linnium.com |

The drawer and the full record are one shared Client View component, reused by Support (ADR LA-12). Quick actions on the record header (log in as client, refund, pause or cancel, change plan) are role-gated and enforced by the backend (LA-13). Every staff action writes to the audit log.

Peak Climbing Co. (trial case), same routes with different data:

| Tab | Screen |
|---|---|
| Overview | [`65:5`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=65-5) |
| Billing and invoices | [`65:1080`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=65-1080) |
| Subscription history | [`73:5`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=73-5) |
| Locations | [`73:910`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=73-910) |
| Account and access | [`73:1705`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=73-1705) |
| Documents | [`73:2522`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=73-2522) |
| Communication | [`74:5`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=74-5) |
| Risk and health | [`74:965`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=74-965) |
| Activity log | [`74:1806`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=74-1806) |

### 1.3 Inbox (Communication)

| Route | Screen | Notes |
|---|---|---|
| `/inbox` | Inbox [`34:6643`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=34-6643) | Email, calls and texts with clients. Tickets stay in Support |
| `/inbox/announcements` | Announcements [`35:5`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=35-5) | One message to many gyms |
| `/inbox/automated` | Automated emails [`35:517`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=35-517) | Each can be turned off, except sign-in and password emails |
| `/inbox/templates` | Templates [`36:5`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=36-5) | Saved replies with fill-in fields like `{{first_name}}` |
| `/inbox/delivery` | Delivery [`36:494`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=36-494) | Sending domain checks, provider status, bounces |

### 1.4 Workspaces

Each workspace has its own secondary nav and accent color (`Workspace/*` tokens). The nav is driven by one config object keyed by workspace (LA-10), not a component per team.

**Sales** (accent `Workspace/Sales`)

| Route | Screen | Notes |
|---|---|---|
| `/workspaces/sales` | Overview [`12:460`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=12-460) | |
| `/workspaces/sales/pipeline` | Pipeline [`15:826`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=15-826) | Deals by stage. Moving a card writes the stage back to HubSpot through the backend |
| `/workspaces/sales/leads` | Leads [`16:1170`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=16-1170) | Leads live in HubSpot. "Qualify" creates the account behind account.linnium.com. Drawn with 2 rows selected |
| `/workspaces/sales/forecast` | Forecast [`17:1510`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=17-1510) | Weighted by stage |
| `/workspaces/sales/reports` | Reports [`18:1825`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=18-1825) | Any report can be emailed on a schedule |
| `/workspaces/sales/partners` | Partners [`19:2125`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=19-2125) | |

**Support** (accent `Workspace/Support`)

| Route | Screen | Notes |
|---|---|---|
| `/workspaces/support` | Overview [`49:5`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=49-5) | |
| `/workspaces/support/tickets` | Tickets [`49:558`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=49-558) | Saved views, filters, bulk actions |
| `/workspaces/support/tickets/[id]` | Ticket detail [`50:5`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=50-5) | Client chip opens the same Client View |
| `/workspaces/support/clients` | Clients [`50:584`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=50-584) | Lookup without a ticket |
| `/workspaces/support/knowledge` | Knowledge base [`51:5`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=51-5) | Articles on help.linnium.com |
| `/workspaces/support/escalations` | Escalations [`51:524`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=51-524) | Past deadline or more than halfway there, most urgent first |
| `/workspaces/support/reports` | Reports [`51:851`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=51-851) | |

Ticket deadlines: a ticket must be started within 4 hours and closed within 2 days. Keep these numbers in `app-config.ts`, the backend owns the real values.

**Marketing** (accent `Workspace/Marketing`)

| Route | Screen |
|---|---|
| `/workspaces/marketing` | Overview [`52:5`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=52-5) |
| `/workspaces/marketing/calendar` | Content calendar [`52:499`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=52-499) |
| `/workspaces/marketing/campaigns` | Campaigns [`53:5`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=53-5) |
| `/workspaces/marketing/audience` | Audience [`53:442`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=53-442) |
| `/workspaces/marketing/analytics` | Analytics [`53:793`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=53-793) |

**HR** (accent `Workspace/HR`)

| Route | Screen |
|---|---|
| `/workspaces/hr` | Overview [`54:5`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=54-5) |
| `/workspaces/hr/roster` | Roster [`54:454`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=54-454) |
| `/workspaces/hr/openings` | Openings [`54:757`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=54-757) |
| `/workspaces/hr/onboarding` | Onboarding [`55:333`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=55-333) |
| `/workspaces/hr/reviews` | Reviews [`55:688`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=55-688) |

### 1.5 AI Center

| Route | Screen | Notes |
|---|---|---|
| `/ai` | Chat [`39:279`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=39-279) | Claude, ChatGPT or Gemini per thread. Every answer shows the model, what it read and the cost |
| `/ai/agents` | Agents [`40:5`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=40-5) | Prebuilt agents by team |
| `/ai/build` | Build [`40:521`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=40-521) | Agent builder. Anything that reads client data gets a review before it goes live |
| `/ai/spaces` | Team spaces [`41:375`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=41-375) | |
| `/ai/knowledge` | Knowledge [`41:785`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=41-785) | What agents may read |
| `/ai/usage` | Usage and budget [`42:5`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=42-5) | A warning before the budget runs out, never a cutoff mid-task |

Model calls go through the backend. No model API keys in this repo.

### 1.6 Settings

| Route | Screen |
|---|---|
| `/settings` | Company [`44:5`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=44-5) |
| `/settings/team` | Team and roles [`44:363`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=44-363) |
| `/settings/billing-rules` | Billing rules [`44:771`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=44-771) (changes apply going forward, never to invoices already sent) |
| `/settings/integrations` | Integrations [`45:5`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=45-5) |
| `/settings/security` | Security and audit [`45:437`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=45-437) |

### 1.7 Popups and states

Popups open over any screen. Esc or a click outside closes them.

| Popup | Panel | Shown in place |
|---|---|---|
| Notifications | [`59:5`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=59-5) | [`59:314`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=59-314) |
| Search | [`59:83`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=59-83) | [`59:625`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=59-625) |
| Help | [`59:182`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=59-182) | [`59:957`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=59-957) |
| Workspace switcher | [`59:251`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=59-251) | [`59:1259`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=59-1259) |

| State | Screen |
|---|---|
| Clients, no matches | [`61:242`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=61-242) |
| Client not found | [`61:630`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=61-630) |
| Inbox, all caught up | [`61:995`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=61-995) |
| Billing, Stripe not responding | [`61:1547`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=61-1547) |
| Billing, no access for this role | [`61:2396`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=61-2396) |
| Search, no results | [`61:3179`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=61-3179) |
| Dashboard, loading | [`61:3284`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=61-3284) |

Every data section needs loading, empty and error states even where only one is drawn. Use the Empty state and Alert banner components.

Accessibility board with hover, pressed, focus and disabled looks for every control and the rules to test against: [`72:5`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=72-5).

### 1.8 Mobile (emergencies only)

HQ on a phone is only for things that cannot wait for the desk.

| Screen | Node |
|---|---|
| Push alerts | [`76:6`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=76-6) |
| Urgent list | [`76:37`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=76-37) |
| A single ticket | [`76:101`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=76-101) |
| What pings your phone (settings) | [`76:159`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=76-159) |

## 2. Layout

Measured from the Sales overview frame:

- Main rail: 80 px wide, dark (`Rail/Background`), 16 px top padding, 4 px between items
- Secondary nav: 240 px wide
- Top bar: 64 px tall, 32 px side padding, 12 px gaps
- Content: 32 px padding, 24 px between sections, 16 px between cards in a row
- Page head, then a row of stat tiles, then card rows

Read exact values from Figma for anything not listed. The HQ file has spacing and radius variables (section 5).

## 3. Staff roles and permissions (decided Dec 24, 2026)

Staff roles are Cognito groups: Owner, Support, Marketing, Developer (LA-05). The table on the Team and roles screen ([`44:363`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=44-363)) is the starting point. Where this section and that Figma table differ, this section wins. It removes billing and Log in as from Developer and adds the rows the table was missing.

| Action | Owner | Support | Marketing | Developer |
|---|---|---|---|---|
| See client records | Yes | Yes | Yes | Yes |
| See client billing and invoices | Yes | Yes | No | No |
| Refund or credit a client | Yes, any amount | Up to one invoice's total. More than that goes to an Owner for approval | No | No |
| Change a client's plan | Yes | Yes | No | No |
| Pause or cancel a subscription | Yes | Yes | No | No |
| Log in as a client (read-only) | Yes | Yes | No | No |
| Allow edits during Log in as | Yes | No | No | No |
| Send a password reset email | Yes | Yes | No | No |
| Preview as member | Yes | Yes | No | No |
| Add an internal note | Yes | Yes | Yes | Yes |
| Reply to clients in the Inbox | Yes | Yes | No | No |
| Send announcements | Yes | Yes | Yes | No |
| Build agents in their team space | Yes | Yes | Yes | Yes |
| Publish agents to everyone | Yes | No | No | No |
| Connect integrations | Yes | No | No | Yes |
| Change billing rules | Yes | No | No | No |
| Invite staff and change roles | Yes | No | No | No |
| See the staff audit log | Yes | No | No | No |

Workspaces and Settings by role:
- Owner: every workspace and every Settings page
- Support: Support workspace
- Marketing: Marketing workspace
- Developer: no workspace for now; Settings > Integrations only
- Sales and HR workspaces: Owner only until those roles exist
- Settings > Company, Billing rules, Team and roles, Security and audit: Owner only

Rules from the Security and audit screen ([`45:437`](https://www.figma.com/design/cUs946nXmyauInNGK8ZTHO/internal.linnium?node-id=45-437)), all enforced by the backend:
- Two-step sign-in is required for all staff. Sessions last 12 hours. A sign-in from a new device emails the Owner
- Log in as is read-only unless an Owner allows edits for that session. A reason is required every time, the session ends after 30 minutes, and the client sees it on their Activity page
- Every staff action goes to the staff audit log, kept 2 years

Refund approval: when Support asks for more than one invoice's total, the request goes to the Owner (a notification plus an item on the client record). The refund only happens after an Owner approves it. Show the pending request on the client's Billing tab.

How to build it:
- Do not check role names in components. The session endpoint returns a list of permission keys (for example `clients.read`, `clients.billing.read`, `clients.refund`, `clients.refund.unlimited`, `clients.plan.change`, `clients.subscription.pause`, `clients.impersonate`, `clients.impersonate.edit`, `clients.password_reset`, `clients.preview_member`, `notes.write`, `inbox.reply`, `announcements.send`, `agents.build`, `agents.publish`, `integrations.manage`, `billing_rules.manage`, `staff.manage`, `audit.read`). `packages/auth` exposes `can(permission)`
- Mock mode maps each role to the keys in the table above, in one file. Put the same mapping in `docs/api-contract.md` so the backend uses it too
- Hide actions a role cannot use. Where Figma has a "no access" state (Billing tab for Marketing, `61:2396`), show it instead of hiding the tab
- The backend checks every one of these again. The frontend check is only for display

## 4. Components

Components page `3:3`. Shared ones go in `packages/ui` (they also exist in the account file).

| Component | Node | Where it goes |
|---|---|---|
| Button | `4:61` | packages/ui |
| Badge | `4:80` | packages/ui |
| Avatar | `4:87` | packages/ui |
| Input | `71:51` | packages/ui |
| Checkbox | `71:72` | packages/ui |
| Toggle | `71:85` | packages/ui (same as account Switch) |
| Card header | `6:482` | packages/ui |
| Empty state | `61:2` | packages/ui |
| Alert banner | `61:74` | packages/ui (same as account Alert) |
| Brand mark / Repyx | `4:7` | packages/ui |
| Logo / Holding icon · On dark | `4:2` | packages/ui as SVG |
| Stat tile | `6:466` | packages/ui |
| Table row | `71:98` | packages/ui, used with TanStack Table |
| Rail item, Main rail | `4:106`, `6:432` | apps/internal |
| Secondary nav, Secondary nav item | `10:1168`, `6:453` | apps/internal |
| Secondary nav / Communication, AI Center, Settings | `33:2170`, `37:488`, `43:314` | apps/internal, as entries in the nav config |
| Top bar | `7:289` | apps/internal |
| Icons (`Icon / ...`) | `3:76` to `3:269`, `10:262` to `10:285` | Use the matching Lucide icon |

## 5. Tokens and type

This block goes in `packages/tokens/src/theme.css` and both apps import it. Values come from the Figma variable collections "Linnium HQ" and "Linnium HQ Spacing" (and "Linnium Account", which matches). If a value here and Figma disagree, Figma wins.

```css
@theme {
  /* Brand */
  --color-black: #0d0d0d;
  --color-off-white: #f7f9fb;
  --color-white: #ffffff;
  --color-teal: #2fe6c8;
  --color-cyan: #04b2d9;
  --color-navy: #012840;
  --color-navy-hover: #0a3a57;
  --color-zoe: #def4f1;

  /* Text */
  --color-text-primary: #0d1b2a;
  --color-text-secondary: #5b6670;
  --color-text-tertiary: #636e7b;
  --color-text-on-dark: #ffffff;
  --color-text-on-dark-muted: #8b96a1;

  /* Borders */
  --color-border: #e3e8ec;
  --color-border-strong: #cfd7de;
  --color-border-input: #7d8796;

  /* Surfaces */
  --color-surface-page: #f7f9fb;
  --color-surface-card: #ffffff;
  --color-surface-subtle: #f1f4f7;
  --color-surface-hover: #eef2f5;

  /* Dark nav (account sidebar and HQ rail) */
  --color-nav-bg: #0d0d0d;
  --color-nav-raised: #1c2024;
  --color-nav-border: #2b3137;
  --color-sidebar-active: #14171a; /* account */
  --color-rail-active: #24292e;    /* HQ */

  /* Status */
  --color-success: #0f7b63;
  --color-success-bg: #e3f5f0;
  --color-warning: #a15c07;
  --color-warning-bg: #fdf1de;
  --color-error: #c23b3b;
  --color-error-bg: #fcebeb;
  --color-info: #0a6e8a;
  --color-info-bg: #e2f4f9;

  /* Product marks */
  --color-repyx-blue: #1f5fa8;
  --color-repyx-ink: #0f1a2b;

  /* HQ workspace accents */
  --color-ws-sales: #1f5fa8;
  --color-ws-marketing: #a94d1b;
  --color-ws-hr: #6a48a8;
  --color-ws-support: #0b8a75;

  /* Focus */
  --color-focus: #0b8a75;       /* light surfaces */
  --color-focus-dark: #2fe6c8;  /* dark nav and sign-in */

  /* Spacing (4 px scale) */
  --spacing: 4px;

  /* Radius */
  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 10px;
  --radius-xl: 14px;

  /* Fonts (set by next/font variables) */
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
  --font-serif: var(--font-instrument-serif); /* sign-in screens only */
}
```

The sign-in screens use the Linnium Site palette (dark surfaces). Pull those values from the Linnium Site Figma file (`F9NO1CakE0dCgsUhOkV4PW`, "Linnium Colors") and add them under a `--color-site-*` prefix in the same file.

Type scale (HQ/* and Account/* text styles are the same):

| Style | Font | Size / line height |
|---|---|---|
| Page title | Geist SemiBold | 24 / 120% |
| Section title | Geist SemiBold | 18 / 130% |
| Card title | Geist Medium | 15 / 140% |
| Body | Geist Regular | 14 / 155% |
| Body small | Geist Regular | 13 / 150% |
| Caption | Geist Regular | 12 / 140% |
| Number large | Geist SemiBold | 28 / 115% |
| Number | Geist Medium | 20 / 120% |
| Label | Geist Medium | 12 / 130% |
| Mono value | Geist Mono Regular | 13 / 140% |
| Button | Geist Medium | 14 / 100% |
| Nav | Geist Medium | 14 / 100% |
| Rail label (HQ only) | Geist Medium | 11 / 120% |

## 6. Business rules shown in the designs

Display these from `packages/config/src/app-config.ts`. The backend owns the real logic.

- Invoice numbers use `INV-YYYY-NNN` (for example `INV-2027-001`)
- Support tickets: started within 4 hours, closed within 2 days
- A trial that ends without a card goes view-only, then closes after 2 years, with email reminders
- Activity and audit logs are kept 2 years
- Leads, deals and companies live in HubSpot. HQ reads and writes them only through the backend (LA-04, LA-18)
- Buffer, Resend, Stripe, PostHog and the AI model providers are also reached only through the backend. No third-party keys in this repo

## 7. Done when (per screen)

- Matches the Figma screen at 1440 px side by side, including copy
- Works in mock mode with fixture data, with loading, empty and error states for every data section
- Keyboard only: every action reachable, focus visible, drawers, popups and dialogs trap and return focus
- Role rules applied, and every staff action that changes data calls the backend (no frontend-only permission checks)
- No hard-coded hex values, pixel values or domains
- Every endpoint used is in `docs/api-contract.md`
- `pnpm build`, `pnpm lint`, `pnpm typecheck` and `pnpm check:copy` pass

## 8. Open items

- Staff SSO: Google Workspace (decided Dec 23, 2026). Still to do: set it up as a federated provider in Cognito
- Sales pipeline drag and drop: approve a library, or ship the keyboard "Move to stage" menu only
- How mobile emergency alerts reach the phone (web push from an installed web app, email or text), and that phones need the Client VPN to reach internal.linnium.com

Resolved Dec 24, 2026:
- Staff role permissions: section 3
