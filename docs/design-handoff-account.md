# account.linnium.com design handoff

Figma file: Account.Linnium, key `agVirjlYU3Y7jJsSn48EzV`.
Open the file: https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium

Every node link below opens that screen directly. With the Figma MCP, pass the file key and the node ID (for example `6:101`).

Pages in the file:
- Foundations: empty, ignore it
- Components `2:2`: every component listed in section 4
- Screens · Desktop `0:1`: 1440 px wide
- Screens · Mobile `29:2`: 390 px wide

Build mobile-first and test at 390, 768, 1024, 1280 and 1440. Below 1024 px the desktop sidebar is replaced by the mobile top bar, org bar and bottom tab bar.

The text labels on the canvas (layers named "Label · ...") are designer notes. Read them for intent, then ignore them. Do not build them.

Sample data in every screen: the business is Northside Fitness, two locations, on Repyx. Use the same names in the mock fixtures. Prices and billing rules are placeholders (ADR AC-10).

Plan names and prices in this file are out of date. The screens show Starter $199, Studio $249 (3 locations included) and Multi-site $399. Use the Repyx site lineup instead (Free, Base $79, Pro $200, Scale from $240, all per location per month), as set out in CLAUDE.md under "Plans and billing placeholders". Northside Fitness is on Base with 2 locations, $158 a month. Screens most affected: Overview, Products, Billing, Change plan, Locations, Add location, Team and Invite teammate (they mention included locations or unlimited staff), the receipt and payment failed emails, and Cancel Repyx.

## 1. Screens and routes

Routes live in `apps/account/app/`. Signed-in pages share one layout with the sidebar and top bar.

| Route | Desktop | Mobile | Notes |
|---|---|---|---|
| `/` | Overview [`6:101`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=6-101) | Overview [`29:3`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=29-3) | Greeting is the business name. Product switcher open: [`6:1037`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=6-1037) |
| `/products` | Products [`21:2`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=21-2) | Products [`37:595`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=37-595) | Repyx card links to `NEXT_PUBLIC_REPYX_APP_URL` |
| `/billing` | Billing [`9:576`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=9-576) | Billing [`31:353`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=31-353) | Plan, payment method, invoices list |
| `/billing/invoices/[id]` | Invoice detail [`52:5882`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=52-5882) | not designed | Use the desktop layout stacked on mobile. Download PDF links to a backend endpoint |
| `/team` | Team [`14:269`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=14-269) | Team [`32:443`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=32-443) | Mobile member details open in a sheet [`32:898`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=32-898) |
| `/security` | Security [`18:2`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=18-2) | Security [`33:343`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=33-343) | Two-step, sessions, sign-in settings |
| `/activity` | Activity [`20:269`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=20-269) | Activity [`34:677`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=34-677) | The client's copy of the activity log. Kept 2 years |
| `/business` | Business details [`23:269`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=23-269) | Business details [`38:932`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=38-932) | Legal name, address, tax details |
| `/locations` | Locations [`23:697`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=23-697) | Locations [`38:1253`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=38-1253) | |
| `/sign-in` | Customer sign-in [`67:2`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=67-2) | Customer sign-in [`67:174`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=67-174) | Dark site style. "Employee" tab links to `NEXT_PUBLIC_INTERNAL_URL/sign-in` |
| `/invite/[token]` | Create sign-in [`53:6105`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=53-6105) | not designed | Step 1 is the invite email (section 3) |
| `/invite/[token]` step 2 | Two-step [`53:6185`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=53-6185) | not designed | |
| first landing after invite | [`53:6253`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=53-6253) | not designed | Overview with a short welcome note |
| `/invite/[token]` expired | [`53:6563`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=53-6563) | not designed | |
| mobile "More" | n/a | More sheet [`34:1130`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=34-1130) | Opened from the tab bar. Holds the pages that do not fit in the tab bar |

The invoice PDF layout is [`52:6429`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=52-6429) (US Letter, 816 by 1056). The backend generates the PDF. It is here so the API and the detail page match it.

### Dialogs

On desktop these are centered dialogs. On mobile, forms open full-screen and short confirms open as a bottom sheet.

| Dialog | Desktop | Mobile |
|---|---|---|
| Change plan | [`10:792`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=10-792) | [`59:1783`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=59-1783) |
| Update card | [`10:1098`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=10-1098) | [`59:1859`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=59-1859) |
| Invite teammate | [`14:948`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=14-948) | [`59:1898`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=59-1898) |
| Create role | [`17:769`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=17-769) | [`59:1960`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=59-1960) |
| Require two-step for everyone | [`18:970`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=18-970) | [`59:2043`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=59-2043) |
| Add location | [`23:1113`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=23-1113) | [`38:1566`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=38-1566) |

### Confirm dialogs

Each one names the exact thing being changed and says what happens next. Destructive buttons use the error style.

| Confirm | Desktop | Mobile |
|---|---|---|
| Cancel a product subscription (Repyx) | [`60:7989`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=60-7989) | [`60:10588`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=60-10588) |
| Remove a teammate | [`60:8273`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=60-8273) | [`60:10810`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=60-10810) |
| Transfer ownership | [`60:8574`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=60-8574) | [`60:10980`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=60-10980) |
| Close the business account | [`60:8750`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=60-8750) | [`60:11146`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=60-11146) |

### Top bar menus

All five are popovers from the top bar. Esc or a click outside closes them.

| Menu | Screen | Component |
|---|---|---|
| Notifications | [`51:4632`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=51-4632) | Menu / Notifications `51:211` |
| Profile | [`51:4884`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=51-4884) | Menu / Profile `51:282` |
| Business switcher | [`51:5109`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=51-5109) | Menu / Business switcher `51:326` |
| Search | [`51:5317`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=51-5317) | Menu / Search `51:395` |
| Help | [`51:5574`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=51-5574) | Menu / Help `51:353` |

### What each role sees

Roles are Owner, Admin, Billing and Member. Owner sees everything. The UI hides what a role cannot do, and the backend refuses it anyway.

| View | Screen | What changes |
|---|---|---|
| Member on Overview | [`45:3625`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=45-3625) | Limited nav, read-only, "Ask an owner" prompts |
| Admin on Billing | [`46:3779`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=46-3779) | Can see billing, cannot change plan or card |
| Billing role on Team | [`46:4234`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=46-4234) | No access screen with who to ask |

Ask Landon for the exact permission table before Phase 4 if the screens leave a case unclear, and record it in `docs/api-contract.md`.

### Payment failed and past due

| State | Desktop | Mobile |
|---|---|---|
| Overview, payment failed banner | [`41:3680`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=41-3680) | not designed, use the Billing mobile pattern |
| Billing, past due | [`41:3182`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=41-3182) | [`43:806`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=43-806) |

The retry dates and grace period shown are an unconfirmed proposal. Read them from `app-config.ts` (AC-10), never hard-code them.

### Empty, loading and error states

| State | Screen |
|---|---|
| Billing, nothing yet | [`54:6419`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=54-6419) |
| Team, only the owner | [`54:6824`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=54-6824) |
| Billing, loading (skeletons) | [`54:7268`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=54-7268) |
| Invoices failed to load | [`54:7782`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=54-7782) |

Every data section needs all three states even where only one is drawn. Use the State / Empty, State / Error and Skeleton components.

### Toasts

| Toast | Screen |
|---|---|
| Card updated (success) | [`55:7152`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=55-7152) |
| Role changed (success) | [`55:7548`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=55-7548), mobile [`55:9506`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=55-9506) |
| Save failed (error, with retry) | [`55:7811`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=55-7811) |
| Several at once | [`55:7951`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=55-7951) |

Toasts announce through an `aria-live` region. Success toasts auto-dismiss. Error toasts stay until dismissed.

## 2. Layout

Measured from the Figma frames:

- Desktop sidebar: 248 px wide, dark (`Sidebar/Background`), padding 20 top and 16 sides
- Desktop main area: top bar 64 px tall with 32 px side padding and 12 px gaps; content padding 28 top and 32 sides with 20 px between sections
- Mobile: top bar 56 px, org bar 58 px, bottom tab bar (component `48:425`)
- Product switcher popover: 340 px wide
- Cards are white on `Surface/Page` with a `Border/Default` 1 px border, radius per Figma

Read exact spacing from Figma for anything not listed. Values sit on the 4 px scale.

## 3. Emails (reference only)

The backend sends these through Resend. They are not built in this repo, but the screens that trigger them must match their wording.

| Email | Node |
|---|---|
| Invite | [`56:7912`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=56-7912) (same as invite step 1 [`53:6057`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=53-6057)) |
| Receipt | [`56:7941`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=56-7941) |
| Card expiring | [`56:8003`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=56-8003) |
| Payment failed | [`56:8050`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=56-8050) |
| Two-step reminder | [`56:8108`](https://www.figma.com/design/agVirjlYU3Y7jJsSn48EzV/Account.Linnium?node-id=56-8108) |

## 4. Components

Figma component names and IDs on the Components page. Build them in `packages/ui` when the HQ file has the same component (see the internal handoff doc), otherwise in `apps/account/components/`.

| Component | Node | Where it goes |
|---|---|---|
| Button (variants) | `3:56` | packages/ui |
| Badge | `3:72` | packages/ui |
| Avatar | `3:79` | packages/ui |
| Nav item | `3:98` | apps/account |
| Sidebar | `5:10` | apps/account |
| Top bar | `5:156` | apps/account |
| Product switcher | `6:998` | apps/account |
| Brand mark / Repyx | `6:97` | packages/ui |
| Logo / Linnium (on dark, on light), Logo / Holding icon | `3:2`, `3:12`, `3:22` | packages/ui as SVG |
| Switch | `48:113` | packages/ui (same as HQ Toggle) |
| Checkbox | `48:117` | packages/ui |
| Chip | `48:122` | packages/ui |
| Tooltip | `48:123` | packages/ui |
| Select | `48:139` | packages/ui |
| Input | `48:148` | packages/ui |
| Search | `48:149` | packages/ui |
| Mobile / Top bar, Mobile / Org bar, Mobile / Tab bar, Mobile / Nav bar | `48:164`, `48:193`, `48:425`, `62:592` | apps/account |
| Menu / Notifications, Profile, Business switcher, Help, Search | `51:211`, `51:282`, `51:326`, `51:353`, `51:395` | apps/account |
| Document / Invoice | `52:461` | apps/account |
| State / Empty, State / Error | `54:301`, `54:325` | packages/ui |
| Skeleton | `54:348` | packages/ui |
| Toast | `55:352` | packages/ui |
| Alert | `62:447` | packages/ui (same as HQ Alert banner) |
| Note | `62:464` | packages/ui |
| Card header | `62:485` | packages/ui |
| Row / Key value | `62:509` | packages/ui |
| Dialog / Header, Dialog / Footer | `62:589`, `62:538` | packages/ui |
| Sheet / Handle | `62:590` | packages/ui (part of Sheet) |
| Icons (`Icon / ...`) | `2:55` to `2:182`, `62:325` | Use the matching Lucide icon. The Figma icons are Lucide |

## 5. Tokens and type

Tokens are shared with HQ. The full `@theme` block is in `docs/design-handoff-internal.md` section 5, and goes in `packages/tokens`. The account file's "Linnium Account" collection has the same values as "Linnium HQ" except:

- account uses `Sidebar/*` names where HQ uses `Rail/*`
- `Sidebar/Active` is `#14171A` (HQ `Rail/Active` is `#24292E`)

Text styles (Account/*) match the HQ type scale in the internal doc, minus "Rail label".

## 6. Done when (per screen)

- Matches the Figma screen at 1440 and 390 px side by side, including copy
- Works in mock mode with the fixture data, and every data section has loading, empty and error states
- Keyboard only: every action reachable, focus visible, dialogs and menus trap and return focus
- Role rules applied for Owner, Admin, Billing and Member
- No hard-coded hex values, pixel values, domains or prices
- Every endpoint used is in `docs/api-contract.md`
- `pnpm build`, `pnpm lint`, `pnpm typecheck` and `pnpm check:copy` pass

## 7. Open items

- "Email me a sign-in link" and "Create an account" on the sign-in screen have no flows designed
- Mobile screens for invoice detail, accept invite and the Overview payment failed banner are not designed; build them responsive from the desktop versions
- Final prices, retry dates, grace period and trial length (AC-10, pre-launch cost review). Placeholders: Repyx site lineup, 14-day trial
- Copy rewritten for per-location pricing is marked `TODO(copy)` until Landon reviews it

Resolved Dec 23, 2026:
- Plan names: Repyx site lineup (Free, Base, Pro, Scale), per location
- Trial length placeholder: 14 days
- Cookie consent: linnium-site writes a `linnium_consent` cookie on `.linnium.com` (see CLAUDE.md "Consent"). Needed before Phase 3

Decided Dec 24, 2026 (details in `docs/open-items.md`):
- Permission table per role: as drawn on the Team page. Admins cannot change plans or payment methods. Owner and Admin can edit business details and locations
- Staff per plan: not decided, so no screen mentions it
- Yearly billing: a discount is possible, free months are not
- Security defaults: signed in for 30 days, signed out after 30 minutes of inactivity, both can be changed
- Buttons to pages with no design or address are hidden until those exist
