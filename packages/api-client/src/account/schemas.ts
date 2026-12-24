import { z } from "zod";

/** Money is in whole US cents. Dates are ISO 8601 in UTC. */
const cents = z.number().int();
const date = z.iso.datetime();

/** One row each in the "Roles and permissions" table, in the same order. */
export const rolePermissions = [
  "products.open",
  "billing.view",
  "billing.manage",
  "team.invite",
  "team.roles",
  "security.manage",
  "account.own",
] as const;
export type RolePermission = (typeof rolePermissions)[number];

/**
 * `business.manage` is editing business details and locations. Only Owner and
 * Admin have it, so it has no row and custom roles cannot get it.
 */
export const permissions = [...rolePermissions, "business.manage"] as const;
export type Permission = (typeof permissions)[number];

export const meSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  /** The server's clock, so "Today" never depends on the device. */
  now: date,
  /** One person can belong to several businesses, with a role in each. */
  businesses: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      /** Owner, Admin, Billing, Member, or the name of a custom role. */
      roleName: z.string(),
      permissions: z.array(z.enum(permissions)),
      locationCount: z.number().int(),
      pendingInviteCount: z.number().int(),
      timeZone: z.string(),
    }),
  ),
});
export type Me = z.infer<typeof meSchema>;
export type Business = Me["businesses"][number];

export const businessSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(),
  website: z.string().nullable(),
  phone: z.string().nullable(),
  supportEmail: z.string().nullable(),
  logoUrl: z.string().nullable(),
  billing: z.object({
    legalName: z.string(),
    address: z.string(),
    contactName: z.string(),
    contactEmail: z.string(),
    invoiceEmail: z.string(),
    taxId: z.string().nullable(),
  }),
  region: z.object({
    timeZone: z.string(),
    timeZoneName: z.string(),
    city: z.string(),
    currency: z.string(),
    dateFormat: z.enum(["month-first", "day-first"]),
    weekStartsOn: z.enum(["monday", "sunday"]),
  }),
});
export type BusinessDetails = z.infer<typeof businessSchema>;

export const locationSchema = z.object({
  id: z.string(),
  name: z.string(),
  isMain: z.boolean(),
  street: z.string(),
  city: z.string(),
  state: z.string(),
  postalCode: z.string(),
  phone: z.string().nullable(),
  timeZoneName: z.string(),
  products: z.array(z.enum(["repyx"])),
  status: z.enum(["active", "archived"]),
});
export type Location = z.infer<typeof locationSchema>;
export const locationsSchema = z.object({
  locations: z.array(locationSchema),
});

const subscriptionSchema = z.object({
  product: z.enum(["repyx"]),
  /** Matches an id in app-config `repyxPlans`. */
  planId: z.string(),
  status: z.enum(["active", "trialing", "past-due", "canceled"]),
  interval: z.enum(["month", "year"]),
  pricePerLocation: cents,
  locationCount: z.number().int(),
  total: cents,
  renewsAt: date,
  addOns: z.array(z.object({ name: z.string(), amount: cents })),
});
export type Subscription = z.infer<typeof subscriptionSchema>;

export const productsSchema = z.object({
  products: z.array(
    z.object({
      subscription: subscriptionSchema,
      /** Null when nothing has reported yet. */
      operational: z.boolean().nullable(),
      updates: z.array(
        z.object({
          id: z.string(),
          at: date,
          title: z.string(),
          body: z.string(),
        }),
      ),
    }),
  ),
  /** "Email me when a new product launches", for this person. */
  emailOnLaunch: z.boolean(),
});
export type Products = z.infer<typeof productsSchema>;

export const billingSchema = z.object({
  nextInvoice: z.object({ amount: cents, dueAt: date }).nullable(),
  monthlyTotal: cents,
  balanceDue: cents,
  paymentMethod: z
    .object({
      brand: z.string(),
      last4: z.string(),
      expMonth: z.number().int(),
      expYear: z.number().int(),
      expiringSoon: z.boolean(),
    })
    .nullable(),
  subscriptions: z.array(subscriptionSchema),
});
export type Billing = z.infer<typeof billingSchema>;

export const invoiceStatuses = ["paid", "due", "refunded"] as const;
export const invoiceSchema = z.object({
  id: z.string(),
  number: z.string(),
  issuedAt: date,
  product: z.enum(["repyx"]),
  description: z.string(),
  amount: cents,
  status: z.enum(invoiceStatuses),
});
export type Invoice = z.infer<typeof invoiceSchema>;
export const invoicesSchema = z.object({
  invoices: z.array(invoiceSchema),
  total: z.number().int(),
});

const productAccessSchema = z
  .object({ product: z.enum(["repyx"]), roleName: z.string() })
  .nullable();

export const teamSchema = z.object({
  members: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      email: z.string(),
      roleId: z.string(),
      access: productAccessSchema,
      twoStep: z.boolean(),
      /** Null when they are active right now. */
      lastActiveAt: date.nullable(),
    }),
  ),
  invites: z.array(
    z.object({
      id: z.string(),
      email: z.string(),
      /** Only set when whoever sent the invite typed one. */
      name: z.string().nullable(),
      roleId: z.string(),
      access: productAccessSchema,
      invitedBy: z.string(),
      invitedAt: date,
      expiresAt: date,
    }),
  ),
  roles: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      isCustom: z.boolean(),
      permissions: z.array(z.enum(permissions)),
    }),
  ),
});
export type Team = z.infer<typeof teamSchema>;
export type Member = Team["members"][number];
export type Role = Team["roles"][number];

export const securityRulesSchema = z.object({
  requireTwoStep: z.boolean(),
  googleSignIn: z.boolean(),
  sessionDays: z.number().int(),
  /** Null means people are never signed out for inactivity. */
  idleMinutes: z.number().int().nullable(),
});
export type SecurityRules = z.infer<typeof securityRulesSchema>;

export const securitySchema = z.object({
  me: z.object({
    emailVerified: z.boolean(),
    passwordChangedAt: date,
    twoStep: z.boolean(),
    passkeys: z.array(z.string()),
    backupCodesLeft: z.number().int(),
    backupCodesTotal: z.number().int(),
    lastSignIn: z.object({ at: date, location: z.string() }),
  }),
  rules: securityRulesSchema,
  twoStepCoverage: z.object({
    on: z.number().int(),
    total: z.number().int(),
    missing: z.array(z.string()),
  }),
  lastChange: z
    .object({ at: date, summary: z.string(), shortSummary: z.string() })
    .nullable(),
  /** Everyone's for owners and admins. Only their own for everyone else. */
  sessions: z.array(
    z.object({
      id: z.string(),
      device: z.string(),
      deviceType: z.enum(["computer", "phone", "tablet"]),
      isCurrent: z.boolean(),
      usedFor: z.string(),
      person: z.string(),
      location: z.string(),
      lastActiveAt: date.nullable(),
    }),
  ),
  recentSignIns: z.array(
    z.object({
      id: z.string(),
      type: z.enum(["signed-in", "new-device", "failed", "two-step-on"]),
      at: date,
      person: z.string(),
      device: z.string().nullable(),
      location: z.string().nullable(),
      attempts: z.number().int().nullable(),
    }),
  ),
});
export type Security = z.infer<typeof securitySchema>;

export const activityAreas = [
  "billing",
  "team",
  "security",
  "business",
  "products",
] as const;
export const activityProducts = ["account", "all", "repyx"] as const;

export const activityEventSchema = z.object({
  id: z.string(),
  at: date,
  /** A null email means Linnium did it, not a person. */
  actor: z.object({
    name: z.string(),
    email: z.string().nullable(),
    roleName: z.string().nullable(),
  }),
  /** The sentence after the actor's name. Strong parts are the key facts. */
  text: z.array(z.object({ text: z.string(), strong: z.boolean() })),
  area: z.enum(activityAreas),
  product: z.enum(activityProducts),
  change: z.object({ from: z.string(), to: z.string() }).nullable(),
  device: z.string().nullable(),
  location: z.string().nullable(),
});
export type ActivityEvent = z.infer<typeof activityEventSchema>;
export const activitySchema = z.object({
  events: z.array(activityEventSchema),
  total: z.number().int(),
  nextCursor: z.string().nullable(),
  /** Everyone who appears in the log, for the person filter. */
  people: z.array(z.object({ email: z.string(), name: z.string() })),
});

export const notificationsSchema = z.object({
  notifications: z.array(
    z.object({
      id: z.string(),
      type: z.enum(["card-expiring", "new-device", "invite", "invoice", "new"]),
      title: z.string(),
      body: z.string(),
      at: date,
      read: z.boolean(),
    }),
  ),
});
export type Notification = z.infer<
  typeof notificationsSchema
>["notifications"][number];

export const searchSchema = z.object({
  invoices: z.array(invoiceSchema),
  people: z.array(
    z.object({ id: z.string(), name: z.string(), email: z.string() }),
  ),
});
