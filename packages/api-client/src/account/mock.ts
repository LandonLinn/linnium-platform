import { apiError, type MockContext, type MockRoutes } from "../server";
import * as sample from "./fixtures";
import {
  securityRulesSchema,
  type ActivityEvent,
  type Billing,
  type BusinessDetails,
  type Location,
  type Me,
  type Products,
  type Team,
} from "./schemas";

// Changes made in mock mode last until the server restarts.
const saved = {
  emailOnLaunch: sample.products.emailOnLaunch,
  rules: sample.security.rules,
  notificationsRead: false,
};

/** Peak Climbing Co. is on a Repyx trial and has just started. */
const peakId = "peak";

const isNew = ({ params, scenario }: MockContext) =>
  params.businessId === peakId || scenario === "empty";

const peakLocation: Location = {
  ...sample.locations[0]!,
  id: "peak-main",
  name: "Peak Climbing Co.",
};

const trial = {
  ...sample.subscription,
  status: "trialing" as const,
  locationCount: 1,
  total: sample.subscription.pricePerLocation,
};

function team(context: MockContext): Team {
  if (!isNew(context)) return sample.team;
  return {
    members: sample.team.members.slice(0, 1).map((member) => ({
      ...member,
      roleId: context.params.businessId === peakId ? "admin" : member.roleId,
    })),
    invites: [],
    roles: sample.roles.filter((role) => !role.isCustom),
  };
}

function billing(context: MockContext): Billing {
  if (context.params.businessId !== peakId) return sample.billing;
  return {
    ...sample.billing,
    nextInvoice: { amount: trial.total, dueAt: trial.renewsAt },
    monthlyTotal: trial.total,
    paymentMethod: null,
    subscriptions: [trial],
  };
}

function business(context: MockContext): BusinessDetails {
  if (context.params.businessId !== peakId) return sample.businessDetails;
  return {
    ...sample.businessDetails,
    id: peakId,
    name: "Peak Climbing Co.",
    website: null,
    phone: null,
    supportEmail: null,
    billing: {
      ...sample.businessDetails.billing,
      legalName: "Peak Climbing Co.",
    },
  };
}

function findActivity(context: MockContext): ActivityEvent[] {
  const { query } = context;
  if (isNew(context)) return [];
  const q = query.get("q")?.trim().toLowerCase();
  const days = Number(query.get("days"));
  const since = days ? Date.parse(sample.now) - days * 86_400_000 : 0;
  return sample.activity.filter(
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

const routes: MockRoutes = {
  "GET /me": (context): Me => {
    const { session, scenario } = context;
    const role =
      sample.roles.find(({ id }) => id === session.mockRole) ??
      sample.roles[0]!;
    const admin = sample.roles.find(({ id }) => id === "admin")!;
    return {
      id: session.userId,
      name: session.name,
      email: session.email,
      now: sample.now,
      businesses: [
        {
          id: "northside",
          name: sample.businessDetails.name,
          roleName: role.name,
          permissions: role.permissions,
          locationCount: sample.locations.length,
          pendingInviteCount:
            scenario === "empty" ? 0 : sample.team.invites.length,
          timeZone: sample.businessDetails.region.timeZone,
        },
        {
          id: peakId,
          name: "Peak Climbing Co.",
          roleName: admin.name,
          permissions: admin.permissions,
          locationCount: 1,
          pendingInviteCount: 0,
          timeZone: sample.businessDetails.region.timeZone,
        },
      ],
    };
  },
  "GET /businesses/:businessId": business,
  "GET /businesses/:businessId/locations": (context) => ({
    locations:
      context.params.businessId === peakId
        ? [peakLocation]
        : context.scenario === "empty"
          ? []
          : sample.locations,
  }),
  "GET /businesses/:businessId/products": (context): Products => ({
    products: sample.products.products.map((product) => ({
      ...product,
      subscription: billing(context).subscriptions[0]!,
      updates: context.scenario === "empty" ? [] : product.updates,
    })),
    emailOnLaunch: saved.emailOnLaunch,
  }),
  "PATCH /businesses/:businessId/products/emails": ({ body }) => {
    const value = (body as { emailOnLaunch?: unknown } | undefined)
      ?.emailOnLaunch;
    if (typeof value !== "boolean") return apiError("invalid-request", 400);
    saved.emailOnLaunch = value;
    return { emailOnLaunch: value };
  },
  "GET /businesses/:businessId/billing": billing,
  "GET /businesses/:businessId/invoices": (context) => {
    const { query } = context;
    const status = query.get("status");
    const matches = isNew(context)
      ? []
      : sample.invoices.filter((item) => !status || item.status === status);
    const offset = Number(query.get("offset")) || 0;
    const limit = Number(query.get("limit")) || 20;
    return {
      invoices: matches.slice(offset, offset + limit),
      total: matches.length,
    };
  },
  "GET /businesses/:businessId/team": team,
  "GET /businesses/:businessId/security": (context) => {
    const { me, sessions, ...rest } = sample.security;
    if (!isNew(context)) {
      return { ...sample.security, rules: saved.rules };
    }
    return {
      ...rest,
      me,
      rules: saved.rules,
      sessions: sessions.slice(0, 1),
      twoStepCoverage: { on: 1, total: 1, missing: [] },
      lastChange: null,
      recentSignIns: [],
    };
  },
  "PATCH /businesses/:businessId/security/rules": ({ body }) => {
    const changes = securityRulesSchema.partial().safeParse(body);
    if (!changes.success) return apiError("invalid-request", 400);
    saved.rules = { ...saved.rules, ...changes.data };
    return saved.rules;
  },
  "GET /businesses/:businessId/security/sign-ins.csv": () =>
    csv("linnium-sign-in-log", [
      ["When (UTC)", "Result", "Person", "Device", "Location"],
      ...sample.security.recentSignIns.map((entry) => [
        entry.at,
        entry.type,
        entry.person,
        entry.device,
        entry.location,
      ]),
    ]),
  "GET /businesses/:businessId/activity": (context) => {
    const matches = findActivity(context);
    const start = Number(context.query.get("cursor")) || 0;
    const limit = Number(context.query.get("limit")) || 20;
    const end = start + limit;
    return {
      events: matches.slice(start, end),
      total: matches.length,
      nextCursor: end < matches.length ? String(end) : null,
      people: [
        ...team(context).members.map(({ email, name }) => ({ email, name })),
        { email: "linnium", name: "Linnium" },
      ],
    };
  },
  "GET /businesses/:businessId/activity.csv": (context) =>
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
  "GET /businesses/:businessId/notifications": (context) => ({
    notifications: isNew(context)
      ? []
      : sample.notifications.map((item) => ({
          ...item,
          read: item.read || saved.notificationsRead,
        })),
  }),
  "POST /businesses/:businessId/notifications/read": () => {
    saved.notificationsRead = true;
    return {
      notifications: sample.notifications.map((item) => ({
        ...item,
        read: true,
      })),
    };
  },
  "GET /businesses/:businessId/search": (context) => {
    const q = (context.query.get("q") ?? "").trim().toLowerCase();
    if (!q || isNew(context)) return { invoices: [], people: [] };
    const has = (...values: string[]) =>
      values.some((value) => value.toLowerCase().includes(q));
    return {
      invoices: sample.invoices
        .filter((item) => has(item.number, item.description))
        .slice(0, 2),
      people: sample.team.members
        .filter((person) => has(person.name, person.email))
        .slice(0, 3)
        .map(({ id, name, email }) => ({ id, name, email })),
    };
  },
};

/**
 * Set a `mock-scenario` cookie to see the other states of every screen:
 * "empty", "error" (everything but /me fails) or "slow".
 */
export const accountMockRoutes: MockRoutes = Object.fromEntries(
  Object.entries(routes).map(([route, handler]) => [
    route,
    async (context: MockContext) => {
      if (
        context.params.businessId &&
        !["northside", peakId].includes(context.params.businessId)
      ) {
        return apiError("not-found", 404);
      }
      if (route !== "GET /me") {
        if (context.scenario === "error") return apiError("unavailable", 503);
        if (context.scenario === "slow") {
          await new Promise((resolve) => setTimeout(resolve, 8000));
        }
      }
      return handler(context);
    },
  ]),
);
