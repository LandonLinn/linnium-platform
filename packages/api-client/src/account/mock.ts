import { appConfig, planFits } from "@linnium/config/app-config";
import { z } from "zod";
import { apiError, type MockContext, type MockRoutes } from "../server";
import * as sample from "./fixtures";
import {
  actorOf,
  addDays,
  DAY,
  mockState,
  peakId,
  record,
  repriceSubscription,
  subscriptionOf,
  type MockState,
} from "./mock-state";
import { dollars, invoiceDetail, invoicePdf } from "./mock-invoice";
import {
  businessSchema,
  locationSchema,
  rolePermissions,
  securityRulesSchema,
  type ActivityEvent,
  type Me,
  type Member,
  type Permission,
  type Products,
  type Security,
} from "./schemas";

const stateOf = ({ params, scenario }: MockContext) =>
  mockState(params.businessId ?? "northside", scenario);

function permissionsOf({ params, session }: MockContext): Permission[] {
  const roleId = params.businessId === peakId ? "admin" : session.mockRole;
  return (sample.roles.find(({ id }) => id === roleId) ?? sample.roles[0]!)
    .permissions;
}

const invalid = () => apiError("invalid-request", 400);
const missing = () => apiError("not-found", 404);

/** A route that changes things: checks the body, then hands over the state. */
function write<T extends z.ZodType>(
  schema: T,
  change: (
    state: MockState,
    body: z.output<T>,
    context: MockContext,
    log: (
      sentence: string,
      area: ActivityEvent["area"],
      change?: ActivityEvent["change"],
    ) => void,
  ) => unknown,
) {
  return (context: MockContext) => {
    const body = schema.safeParse(context.body);
    if (!body.success) return invalid();
    const state = stateOf(context);
    return change(state, body.data, context, (sentence, area, detail) =>
      record(state, actorOf(context, state), sentence, area, detail),
    );
  };
}
const noBody = z.unknown();

/** What this person sees: everyone's sessions, or only their own. */
function security(context: MockContext): Security {
  const state = stateOf(context);
  const { session } = context;
  const { members } = state.team;
  const person = members.find(({ email }) => email === session.email);
  const without = members.filter(({ twoStep }) => !twoStep);
  const data: Security = {
    ...state.security,
    twoStepCoverage: {
      on: members.length - without.length,
      total: members.length,
      missing: without.map(({ name, email, roleId }) => ({
        name,
        email,
        roleName: state.team.roles.find(({ id }) => id === roleId)?.name ?? "",
      })),
    },
  };
  if (permissionsOf(context).includes("security.manage")) return data;
  const isPerson = (entry: { person: string }) => entry.person === session.name;
  const own = data.sessions.filter(isPerson);
  return {
    ...data,
    me: person?.twoStep
      ? data.me
      : {
          ...data.me,
          twoStep: false,
          passkeys: [],
          backupCodesLeft: 0,
          backupCodesTotal: 0,
        },
    sessions: (own.length
      ? own
      : [
          {
            ...data.sessions[0]!,
            id: "own",
            device: "Chrome on Windows",
            person: session.name,
          },
        ]
    ).map((item, index) =>
      index === 0 ? { ...item, isCurrent: true, lastActiveAt: null } : item,
    ),
    recentSignIns: data.recentSignIns.filter(isPerson),
  };
}

function findActivity(context: MockContext): ActivityEvent[] {
  const { query, session } = context;
  const state = stateOf(context);
  const q = query.get("q")?.trim().toLowerCase();
  const days = Number(query.get("days"));
  const since = days ? Date.parse(state.now) - days * DAY : 0;
  let events = state.activity;
  // Members only get their own events.
  if (!permissionsOf(context).some((name) => name !== "products.open")) {
    events = events.filter(({ actor }) => actor.email === session.email);
    if (events.length === 0) events = sample.memberActivity;
  }
  return events.filter(
    (event) =>
      Date.parse(event.at) >= since &&
      (!query.get("area") || event.area === query.get("area")) &&
      (!query.get("product") || event.product === query.get("product")) &&
      (!query.get("person") ||
        (event.actor.email ?? "linnium") === query.get("person")) &&
      (!q ||
        `${event.actor.name} ${event.text.map(({ text }) => text).join("")}`
          .toLowerCase()
          .includes(q)),
  );
}

function csv(name: string, rows: (string | null)[][]) {
  const cell = (value: string | null) =>
    `"${(value ?? "").replaceAll('"', '""')}"`;
  return new Response(
    rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n",
    {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="${name}.csv"`,
      },
    },
  );
}

const planChoice = z.object({
  planId: z.enum(appConfig.repyxPlans.map(({ id }) => id)),
  interval: z.enum(["month", "year"]),
});

/** The backend's rules for which plans fit, and what one costs. */
function pricePlan(state: MockState, choice: z.output<typeof planChoice>) {
  const plan = appConfig.repyxPlans.find(({ id }) => id === choice.planId)!;
  const { locationCount } = subscriptionOf(state);
  if (!planFits(plan, locationCount)) return null;
  const months = choice.interval === "year" ? 12 : 1;
  const discount = months === 12 ? (appConfig.yearlyDiscountPercent ?? 0) : 0;
  return Math.round(
    plan.pricePerLocation * 100 * months * (1 - discount / 100),
  );
}

function planPreview(state: MockState, choice: z.output<typeof planChoice>) {
  const price = pricePlan(state, choice);
  if (price === null) return null;
  const current = subscriptionOf(state);
  const total = price * current.locationCount;
  const renews = Date.parse(current.renewsAt);
  const share = (interval: string) =>
    (renews - Date.parse(state.now)) / DAY / (interval === "year" ? 365 : 31);
  const free = current.status === "trialing";
  const left = Math.min(1, Math.ceil(share("month") * 31) / 31);
  const charge = free ? 0 : Math.round(total * left);
  const credit = free ? 0 : Math.round(current.total * left);
  return {
    charge,
    credit,
    periodStart: state.now,
    periodEnd: addDays(current.renewsAt, -1),
    dueToday: Math.max(0, charge - credit),
    creditLeft: Math.max(0, credit - charge),
    nextInvoice: { amount: total, dueAt: current.renewsAt },
  };
}

function settlePastDue(state: MockState) {
  const { pastDue } = state.billing;
  if (!pastDue) return;
  const invoice = state.invoices.find(({ id }) => id === pastDue.invoiceId);
  if (invoice) invoice.status = "paid";
  state.billing.pastDue = null;
  state.billing.balanceDue = 0;
  subscriptionOf(state).status = "active";
}

const access = z
  .object({ product: z.enum(["repyx"]), roleName: z.string() })
  .nullable();
const roleBody = z.object({
  name: z.string().trim().min(1),
  description: z.string().nullable(),
  permissions: z.array(z.enum(rolePermissions)),
});
const roleName = (state: MockState, id: string) =>
  state.team.roles.find((role) => role.id === id)?.name ?? "";

/** Nobody can hand out a permission they do not have themselves. */
const canGive = (context: MockContext, state: MockState, roleId: string) => {
  const role = state.team.roles.find(({ id }) => id === roleId);
  const mine = permissionsOf(context);
  return (
    !!role &&
    role.id !== "owner" &&
    role.permissions.every((p) => mine.includes(p))
  );
};

const findMember = (state: MockState, { params }: MockContext) =>
  state.team.members.find(({ id }) => id === params.memberId);

const invoiceOf = (state: MockState, { params }: MockContext) =>
  state.invoices.find(({ id }) => id === params.invoiceId);

const matchesStatus = (status: string | null) => (item: { status: string }) =>
  !status ||
  item.status === status ||
  (status === "due" && item.status === "past-due");

const businessBody = businessSchema
  .pick({
    name: true,
    type: true,
    website: true,
    phone: true,
    supportEmail: true,
  })
  .partial()
  .extend({
    billing: businessSchema.shape.billing.partial().optional(),
    region: businessSchema.shape.region.partial().optional(),
  });

type Route = MockRoutes[string];
type Guard = Permission | Permission[] | null;

/** Each route with the permission it needs. A list means any one of them. */
const routes: Record<string, [Guard, Route]> = {
  "GET /me": [
    null,
    (context): Me => {
      const { session } = context;
      const inBusiness = (businessId: string, roleId: string) => {
        const state = mockState(businessId, context.scenario);
        const { details, team } = state;
        const role =
          team.roles.find(({ id }) => id === roleId) ?? team.roles[0]!;
        const member = team.members.find(
          ({ email }) => email === session.email,
        );
        const isMember = role.id === "member";
        return {
          id: businessId,
          name: details.name,
          roleName: role.name,
          permissions: role.permissions,
          locationCount: state.locations.filter(
            ({ status }) => status === "active",
          ).length,
          pendingInviteCount: team.invites.length,
          timeZone: details.region.timeZone,
          access: {
            product: "repyx" as const,
            roleName:
              member?.access?.roleName ?? (isMember ? "Coach" : role.name),
            // Someone who just accepted an invite has not opened it yet.
            lastOpenedAt:
              isMember && member ? null : "2026-12-18T14:40:00.000Z",
          },
        };
      };
      const businesses = [
        inBusiness("northside", session.mockRole ?? "owner"),
        // The sample member and billing person only belong to Northside.
        ...(["owner", "admin"].includes(session.mockRole ?? "owner")
          ? [inBusiness(peakId, "admin")]
          : []),
      ];
      return {
        id: session.userId,
        name: session.name,
        email: session.email,
        now: mockState("northside", context.scenario).now,
        businesses,
      };
    },
  ],

  // Business
  "GET /businesses/:businessId": [null, (context) => stateOf(context).details],
  "PATCH /businesses/:businessId": [
    ["business.manage", "billing.manage"],
    write(businessBody, (state, body, context, log) => {
      const { billing, region, ...profile } = body;
      const mine = permissionsOf(context);
      if (
        (region || Object.keys(profile).length) &&
        !mine.includes("business.manage")
      ) {
        return apiError("forbidden", 403);
      }
      const old = state.details;
      state.details = {
        ...old,
        ...profile,
        billing: { ...old.billing, ...billing },
        region: { ...old.region, ...region },
      };
      log("edited the *business details*", "business");
      return state.details;
    }),
  ],
  "PUT /businesses/:businessId/logo": [
    "business.manage",
    write(
      z.object({
        image: z.string().regex(/^data:image\/(png|svg\+xml);base64,/),
      }),
      (state, { image }, _, log) => {
        state.details.logoUrl = image;
        log("changed the *logo*", "business");
        return state.details;
      },
    ),
  ],
  "GET /businesses/:businessId/contacts": [
    null,
    (context) => {
      const { members, roles } = stateOf(context).team;
      return {
        contacts: members.flatMap(({ name, email, roleId }) => {
          const role = roles.find(({ id }) => id === roleId);
          return role &&
            (["owner", "admin"].includes(role.id) ||
              role.permissions.includes("billing.manage"))
            ? [
                {
                  name,
                  email,
                  roleName: role.name,
                  permissions: role.permissions,
                },
              ]
            : [];
        }),
      };
    },
  ],
  "POST /businesses/:businessId/ownership-transfers": [
    "account.own",
    write(z.object({ memberId: z.string() }), (state, body, _, log) => {
      const member = state.team.members.find(({ id }) => id === body.memberId);
      if (member?.roleId !== "admin") return invalid();
      log(`asked *${member.name}* to become the owner`, "business");
      return { expiresAt: addDays(state.now, 7) };
    }),
  ],
  "POST /businesses/:businessId/close": [
    "account.own",
    write(z.object({ confirmName: z.string() }), (state, { confirmName }) =>
      confirmName === state.details.name
        ? {
            dataDeletedAt: addDays(
              state.now,
              appConfig.billing.reopenClosedAccountDays,
            ),
          }
        : invalid(),
    ),
  ],

  // Locations
  "GET /businesses/:businessId/locations": [
    null,
    (context) => ({ locations: stateOf(context).locations }),
  ],
  "POST /businesses/:businessId/locations": [
    "business.manage",
    write(
      locationSchema.omit({ id: true, isMain: true, status: true }),
      (state, body, _, log) => {
        state.locations.push({
          ...body,
          id: `loc-${Date.now()}`,
          isMain: state.locations.length === 0,
          status: "active",
        });
        repriceSubscription(state);
        log(`added the *${body.name}* location`, "business");
        return { locations: state.locations };
      },
    ),
  ],
  "PATCH /businesses/:businessId/locations/:locationId": [
    "business.manage",
    write(
      locationSchema.omit({ id: true }).partial(),
      (state, body, { params }, log) => {
        const location = state.locations.find(
          ({ id }) => id === params.locationId,
        );
        if (!location) return missing();
        if (body.isMain) {
          for (const other of state.locations) other.isMain = false;
        }
        if (location.isMain && body.status === "archived") return invalid();
        Object.assign(location, body);
        repriceSubscription(state);
        const what = body.isMain
          ? "made *?* the main location"
          : body.status === "archived"
            ? "archived *?*"
            : body.status === "active"
              ? "restored *?*"
              : "edited *?*";
        log(what.replace("?", location.name), "business");
        return { locations: state.locations };
      },
    ),
  ],

  // Products and billing
  "GET /businesses/:businessId/products": [
    null,
    (context): Products => {
      const state = stateOf(context);
      const subscription = subscriptionOf(state);
      return {
        products: [
          {
            product: "repyx",
            status: subscription.status,
            subscription: permissionsOf(context).includes("billing.view")
              ? subscription
              : null,
            operational: true,
            updates: state.updates,
          },
        ],
        emailOnLaunch: state.emailOnLaunch,
      };
    },
  ],
  "PATCH /businesses/:businessId/products/emails": [
    null,
    write(z.object({ emailOnLaunch: z.boolean() }), (state, body) => {
      state.emailOnLaunch = body.emailOnLaunch;
      return body;
    }),
  ],
  "GET /businesses/:businessId/billing": [
    "billing.view",
    (context) => stateOf(context).billing,
  ],
  "GET /businesses/:businessId/subscriptions/:product/preview": [
    "billing.manage",
    (context) => {
      const choice = planChoice.safeParse(Object.fromEntries(context.query));
      if (!choice.success) return invalid();
      return planPreview(stateOf(context), choice.data) ?? invalid();
    },
  ],
  "PATCH /businesses/:businessId/subscriptions/:product": [
    "billing.manage",
    write(planChoice, (state, choice, _, log) => {
      const price = pricePlan(state, choice);
      if (price === null) return invalid();
      const subscription = subscriptionOf(state);
      const name = (id: string) =>
        appConfig.repyxPlans.find((plan) => plan.id === id)?.name ?? id;
      const change = {
        from: name(subscription.planId),
        to: name(choice.planId),
      };
      Object.assign(subscription, choice, {
        pricePerLocation: price,
        endsAt: null,
      });
      repriceSubscription(state);
      log(`changed the Repyx plan to *${change.to}*`, "billing", change);
      return state.billing;
    }),
  ],
  "POST /businesses/:businessId/subscriptions/:product/cancellation": [
    "billing.manage",
    write(z.object({ reason: z.string().nullable() }), (state, _, __, log) => {
      const subscription = subscriptionOf(state);
      subscription.endsAt = subscription.renewsAt;
      repriceSubscription(state);
      log("canceled *Repyx*", "billing");
      return state.billing;
    }),
  ],
  "DELETE /businesses/:businessId/subscriptions/:product/cancellation": [
    "billing.manage",
    write(noBody, (state, _, __, log) => {
      subscriptionOf(state).endsAt = null;
      repriceSubscription(state);
      log("kept *Repyx*", "billing");
      return state.billing;
    }),
  ],
  "POST /businesses/:businessId/payment-methods/setup": [
    "billing.manage",
    () => ({ provider: "mock", clientSecret: "mock" }),
  ],
  "POST /businesses/:businessId/payment-methods": [
    "billing.manage",
    write(
      z.object({
        // pm_mock_<brand>_<last4>_<month>_<year>, made by the card form.
        token: z.string().regex(/^pm_mock_[A-Za-z]+_\d{4}_\d{1,2}_\d{4}$/),
        use: z.enum(["default", "backup"]),
      }),
      (state, { token, use }, _, log) => {
        const [brand = "", last4 = "", month, year] = token.split("_").slice(2);
        const card = {
          brand,
          last4,
          expMonth: Number(month),
          expYear: Number(year),
          expiringSoon: false,
        };
        if (use === "backup") {
          state.billing.backupPaymentMethod = card;
          log(`added a backup card, *${brand} •••• ${last4}*`, "billing");
        } else {
          state.billing.paymentMethod = card;
          log(`updated the card to *${brand} •••• ${last4}*`, "billing");
          settlePastDue(state);
        }
        return state.billing;
      },
    ),
  ],
  "GET /businesses/:businessId/invoices": [
    "billing.view",
    (context) => {
      const { query } = context;
      const matches = stateOf(context).invoices.filter(
        matchesStatus(query.get("status")),
      );
      const offset = Number(query.get("offset")) || 0;
      const limit = Number(query.get("limit")) || 20;
      return {
        invoices: matches.slice(offset, offset + limit),
        total: matches.length,
      };
    },
  ],
  "GET /businesses/:businessId/invoices.pdf": [
    "billing.view",
    (context) => {
      const state = stateOf(context);
      return invoicePdf(
        state.invoices.map((invoice) => invoiceDetail(state, invoice)),
        "linnium-invoices",
      );
    },
  ],
  "GET /businesses/:businessId/invoices/:invoiceId": [
    "billing.view",
    (context) => {
      const state = stateOf(context);
      const invoice = invoiceOf(state, context);
      return invoice ? invoiceDetail(state, invoice) : missing();
    },
  ],
  "GET /businesses/:businessId/invoices/:invoiceId/pdf": [
    "billing.view",
    (context) => {
      const state = stateOf(context);
      const invoice = invoiceOf(state, context);
      return invoice
        ? invoicePdf([invoiceDetail(state, invoice)], invoice.number)
        : missing();
    },
  ],
  "POST /businesses/:businessId/invoices/:invoiceId/email": [
    "billing.view",
    (context) => {
      const state = stateOf(context);
      return invoiceOf(state, context)
        ? { sentTo: state.details.billing.invoiceEmail }
        : missing();
    },
  ],
  "POST /businesses/:businessId/invoices/:invoiceId/pay": [
    "billing.manage",
    write(noBody, (state, _, context, log) => {
      const invoice = invoiceOf(state, context);
      if (invoice?.status !== "past-due") return invalid();
      log(
        `paid *${dollars(invoice.amount)}* for *${invoice.number}*`,
        "billing",
      );
      settlePastDue(state);
      return state.billing;
    }),
  ],

  // Team
  "GET /businesses/:businessId/team": [
    ["team.invite", "team.roles"],
    (context) => stateOf(context).team,
  ],
  "POST /businesses/:businessId/invites": [
    "team.invite",
    write(
      z.object({
        emails: z.array(z.email()).min(1).max(20),
        roleId: z.string(),
        access,
      }),
      (state, body, context, log) => {
        if (!canGive(context, state, body.roleId)) {
          return apiError("forbidden", 403);
        }
        const { invites, members } = state.team;
        const taken = [...invites, ...members].map(({ email }) => email);
        if (body.emails.some((email) => taken.includes(email))) {
          return apiError("already-invited", 409);
        }
        for (const email of body.emails) {
          invites.push({
            id: `invite-${email}`,
            email,
            name: null,
            roleId: body.roleId,
            access: body.access,
            invitedBy: context.session.name,
            invitedAt: state.now,
            expiresAt: addDays(state.now, 7),
          });
          log(`invited *${email}* as ${roleName(state, body.roleId)}`, "team");
        }
        return state.team;
      },
    ),
  ],
  "POST /businesses/:businessId/invites/:inviteId/resend": [
    "team.invite",
    write(noBody, (state, _, { params }, log) => {
      const invite = state.team.invites.find(
        ({ id }) => id === params.inviteId,
      );
      if (!invite) return missing();
      invite.expiresAt = addDays(state.now, 7);
      log(`resent the invite to *${invite.email}*`, "team");
      return state.team;
    }),
  ],
  "DELETE /businesses/:businessId/invites/:inviteId": [
    "team.invite",
    write(noBody, (state, _, { params }, log) => {
      const invite = state.team.invites.find(
        ({ id }) => id === params.inviteId,
      );
      if (!invite) return missing();
      state.team.invites = state.team.invites.filter((item) => item !== invite);
      log(`revoked the invite to *${invite.email}*`, "team");
      return state.team;
    }),
  ],
  "PATCH /businesses/:businessId/members/:memberId": [
    "team.roles",
    write(
      z.object({ roleId: z.string().optional(), access: access.optional() }),
      (state, body, context, log) => {
        const member = findMember(state, context);
        if (!member) return missing();
        if (member.roleId === "owner") return apiError("forbidden", 403);
        if (body.roleId && body.roleId !== member.roleId) {
          if (!canGive(context, state, body.roleId)) {
            return apiError("forbidden", 403);
          }
          const change = {
            from: roleName(state, member.roleId),
            to: roleName(state, body.roleId),
          };
          member.roleId = body.roleId;
          log(
            `changed *${member.name}*’s account role from ${change.from} to *${change.to}*`,
            "team",
            change,
          );
        }
        if (body.access !== undefined) {
          member.access = body.access;
          log(`changed what *${member.name}* can open`, "team");
        }
        return state.team;
      },
    ),
  ],
  "DELETE /businesses/:businessId/members/:memberId": [
    "team.invite",
    write(noBody, (state, _, context, log) => {
      const member = findMember(state, context);
      if (!member) return missing();
      if (member.roleId === "owner") return apiError("forbidden", 403);
      state.team.members = state.team.members.filter((item) => item !== member);
      state.security.sessions = state.security.sessions.filter(
        ({ person }) => person !== member.name,
      );
      log(`removed *${member.name}*`, "team");
      return state.team;
    }),
  ],
  "POST /businesses/:businessId/members/:memberId/two-step-reminder": [
    "team.invite",
    write(noBody, (state, _, context, log) => {
      const member: Member | undefined = findMember(state, context);
      if (!member) return missing();
      log(`sent *${member.name}* a two-step reminder`, "team");
      return { sentTo: member.email };
    }),
  ],
  "POST /businesses/:businessId/roles": [
    "team.roles",
    write(roleBody, (state, body, context, log) => {
      const mine = permissionsOf(context);
      if (!body.permissions.every((name) => mine.includes(name))) {
        return apiError("forbidden", 403);
      }
      const same = body.name.toLowerCase();
      if (state.team.roles.some(({ name }) => name.toLowerCase() === same)) {
        return apiError("name-taken", 409);
      }
      state.team.roles.push({
        ...body,
        id: `role-${Date.now()}`,
        isCustom: true,
      });
      log(`created the custom role *${body.name}*`, "team");
      return state.team;
    }),
  ],
  "PATCH /businesses/:businessId/roles/:roleId": [
    "team.roles",
    write(roleBody, (state, body, { params }, log) => {
      const role = state.team.roles.find(({ id }) => id === params.roleId);
      if (!role?.isCustom) return missing();
      Object.assign(role, body);
      log(`edited the custom role *${body.name}*`, "team");
      return state.team;
    }),
  ],
  "DELETE /businesses/:businessId/roles/:roleId": [
    "team.roles",
    write(noBody, (state, _, { params }, log) => {
      const role = state.team.roles.find(({ id }) => id === params.roleId);
      if (!role?.isCustom) return missing();
      for (const person of [...state.team.members, ...state.team.invites]) {
        if (person.roleId === role.id) person.roleId = "member";
      }
      state.team.roles = state.team.roles.filter((item) => item !== role);
      log(`deleted the custom role *${role.name}*`, "team");
      return state.team;
    }),
  ],

  // Security
  "GET /businesses/:businessId/security": [null, security],
  "PATCH /businesses/:businessId/security/rules": [
    "security.manage",
    write(
      securityRulesSchema.partial().extend({
        emailMissing: z.boolean().optional(),
      }),
      ({ security: data, ...state }, body, _, log) => {
        const changes = { ...body };
        // Only asks for an email to be sent. It is not a rule to keep.
        delete changes.emailMissing;
        data.rules = { ...data.rules, ...changes };
        if (!data.rules.requireTwoStep) data.rules.twoStepStartsAt = null;
        data.lastChange = {
          at: state.now,
          summary: "Security rules changed",
          shortSummary: "Rules changed",
        };
        log("changed the *security rules*", "security");
        return data.rules;
      },
    ),
  ],
  "DELETE /businesses/:businessId/security/sessions/:sessionId": [
    null,
    (context) => {
      const state = stateOf(context);
      const { sessionId } = context.params;
      if (!security(context).sessions.some(({ id }) => id === sessionId)) {
        return missing();
      }
      state.security.sessions = state.security.sessions.filter(
        ({ id }) => id !== sessionId,
      );
      record(
        state,
        actorOf(context, state),
        "signed out *a device*",
        "security",
      );
      return security(context);
    },
  ],
  "POST /businesses/:businessId/security/sessions/sign-out-others": [
    null,
    (context) => {
      const state = stateOf(context);
      const gone = security(context)
        .sessions.filter(({ isCurrent }) => !isCurrent)
        .map(({ id }) => id);
      state.security.sessions = state.security.sessions.filter(
        ({ id }) => !gone.includes(id),
      );
      record(
        state,
        actorOf(context, state),
        "signed out *all other sessions*",
        "security",
      );
      return security(context);
    },
  ],
  "GET /businesses/:businessId/security/sign-ins.csv": [
    "security.manage",
    (context) =>
      csv("linnium-sign-in-log", [
        ["When (UTC)", "Result", "Person", "Device", "Location"],
        ...stateOf(context).security.recentSignIns.map((entry) => [
          entry.at,
          entry.type,
          entry.person,
          entry.device,
          entry.location,
        ]),
      ]),
  ],

  // Activity, notifications and search
  "GET /businesses/:businessId/activity": [
    null,
    (context) => {
      const matches = findActivity(context);
      const start = Number(context.query.get("cursor")) || 0;
      const limit = Number(context.query.get("limit")) || 20;
      const end = start + limit;
      return {
        events: matches.slice(start, end),
        total: matches.length,
        nextCursor: end < matches.length ? String(end) : null,
        people: permissionsOf(context).some((name) => name !== "products.open")
          ? [
              ...stateOf(context).team.members.map(({ email, name }) => ({
                email,
                name,
              })),
              { email: "linnium", name: "Linnium" },
            ]
          : [{ email: context.session.email, name: context.session.name }],
      };
    },
  ],
  "GET /businesses/:businessId/activity.csv": [
    null,
    (context) =>
      csv("linnium-activity", [
        ["When (UTC)", "Who", "What", "Area", "Product", "Device", "Location"],
        ...findActivity(context).map((event) => [
          event.at,
          event.actor.name,
          event.text.map(({ text }) => text).join(""),
          event.area,
          event.product,
          event.device,
          event.location,
        ]),
      ]),
  ],
  "GET /businesses/:businessId/notifications": [
    null,
    (context) => {
      const mine = permissionsOf(context);
      const needs = {
        "card-expiring": "billing.view",
        invoice: "billing.view",
        invite: "team.invite",
        "new-device": "security.manage",
        new: "products.open",
      } as const;
      return {
        notifications: stateOf(context).notifications.filter(({ type }) =>
          mine.includes(needs[type]),
        ),
      };
    },
  ],
  "POST /businesses/:businessId/notifications/read": [
    null,
    (context) => {
      const state = stateOf(context);
      for (const item of state.notifications) item.read = true;
      return { notifications: state.notifications };
    },
  ],
  "GET /businesses/:businessId/search": [
    null,
    (context) => {
      const q = (context.query.get("q") ?? "").trim().toLowerCase();
      const state = stateOf(context);
      const mine = permissionsOf(context);
      const has = (...values: string[]) =>
        !!q && values.some((value) => value.toLowerCase().includes(q));
      return {
        invoices: mine.includes("billing.view")
          ? state.invoices
              .filter((item) => has(item.number, item.description))
              .slice(0, 2)
          : [],
        people: mine.includes("team.invite")
          ? state.team.members
              .filter((person) => has(person.name, person.email))
              .slice(0, 3)
              .map(({ id, name, email }) => ({ id, name, email }))
          : [],
      };
    },
  ],
};

/**
 * Set a `mock-scenario` cookie to see the other states of every screen:
 * "empty", "past-due", "error" (everything but /me fails), "save-error" (only
 * changes fail) or "slow".
 */
export const accountMockRoutes: MockRoutes = Object.fromEntries(
  Object.entries(routes).map(([route, [guard, handler]]) => [
    route,
    async (context: MockContext) => {
      const { params, scenario } = context;
      if (
        params.businessId &&
        !["northside", peakId].includes(params.businessId)
      ) {
        return missing();
      }
      if (route !== "GET /me") {
        const fails =
          scenario === "error" ||
          (scenario === "save-error" && !route.startsWith("GET"));
        if (fails) return apiError("unavailable", 503);
        if (scenario === "slow") {
          await new Promise((resolve) => setTimeout(resolve, 8000));
        }
      }
      const needed = guard === null ? [] : [guard].flat();
      const mine = permissionsOf(context);
      if (needed.length && !needed.some((name) => mine.includes(name))) {
        return apiError("forbidden", 403);
      }
      return handler(context);
    },
  ]),
);
