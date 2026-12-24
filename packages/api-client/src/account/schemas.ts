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
      /** What this person can open. Null without product access. */
      access: z
        .object({
          product: z.enum(["repyx"]),
          roleName: z.string(),
          lastOpenedAt: date.nullable(),
        })
        .nullable(),
    }),
  ),
});
export type Me = z.infer<typeof meSchema>;
export type Business = Me["businesses"][number];

const addressFields = {
  street: z.string(),
  city: z.string(),
  state: z.string(),
  postalCode: z.string(),
};

/** Who to ask. Owners, admins and anyone who can change billing. */
export const contactsSchema = z.object({
  contacts: z.array(
    z.object({
      name: z.string(),
      email: z.string(),
      roleName: z.string(),
      permissions: z.array(z.enum(permissions)),
    }),
  ),
});
export type Contact = z.infer<typeof contactsSchema>["contacts"][number];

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
    ...addressFields,
    contactName: z.string(),
    contactEmail: z.string(),
    invoiceEmail: z.string(),
    taxId: z.string().nullable(),
  }),
  region: z.object({
    timeZone: z.string(),
    city: z.string(),
    currency: z.string(),
    dateFormat: z.enum(["month-first", "day-first"]),
    weekStartsOn: z.enum(["monday", "sunday"]),
  }),
});
export type BusinessDetails = z.infer<typeof businessSchema>;

/** Any part can be left out. Parts that are sent are replaced field by field. */
export type BusinessChanges = Partial<
  Pick<
    BusinessDetails,
    "name" | "type" | "website" | "phone" | "supportEmail"
  > & {
    billing: Partial<BusinessDetails["billing"]>;
    region: Partial<Omit<BusinessDetails["region"], "city">>;
  }
>;

export const locationSchema = z.object({
  id: z.string(),
  name: z.string(),
  isMain: z.boolean(),
  ...addressFields,
  phone: z.string().nullable(),
  timeZone: z.string(),
  products: z.array(z.enum(["repyx"])),
  status: z.enum(["active", "archived"]),
});
export type Location = z.infer<typeof locationSchema>;
export type LocationInput = Omit<Location, "id" | "isMain" | "status">;
export const locationsSchema = z.object({
  locations: z.array(locationSchema),
});

export const subscriptionStatuses = [
  "active",
  "trialing",
  "past-due",
  "canceled",
] as const;
export type SubscriptionStatus = (typeof subscriptionStatuses)[number];

const subscriptionSchema = z.object({
  product: z.enum(["repyx"]),
  /** Matches an id in app-config `repyxPlans`. */
  planId: z.string(),
  status: z.enum(subscriptionStatuses),
  interval: z.enum(["month", "year"]),
  pricePerLocation: cents,
  locationCount: z.number().int(),
  total: cents,
  renewsAt: date,
  /** Set when it is canceled but still paid for until this date. */
  endsAt: date.nullable(),
  addOns: z.array(z.object({ name: z.string(), amount: cents })),
});
export type Subscription = z.infer<typeof subscriptionSchema>;

export const productsSchema = z.object({
  products: z.array(
    z.object({
      product: z.enum(["repyx"]),
      status: z.enum(subscriptionStatuses),
      /** Null for roles without `billing.view`. */
      subscription: subscriptionSchema.nullable(),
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

const cardSchema = z.object({
  brand: z.string(),
  last4: z.string(),
  expMonth: z.number().int(),
  expYear: z.number().int(),
  expiringSoon: z.boolean(),
});
export type PaymentCard = z.infer<typeof cardSchema>;

export const billingSchema = z.object({
  nextInvoice: z.object({ amount: cents, dueAt: date }).nullable(),
  monthlyTotal: cents,
  balanceDue: cents,
  /**
   * Set after a failed charge. Retry and grace period dates follow from
   * `declinedAt` and the billing rules in app-config.
   */
  pastDue: z
    .object({
      invoiceId: z.string(),
      amount: cents,
      declinedAt: date,
      /** Who got the payment failed email. */
      emailed: z.array(z.object({ name: z.string(), email: z.string() })),
    })
    .nullable(),
  paymentMethod: cardSchema.nullable(),
  /** Charged when the main card is declined. */
  backupPaymentMethod: cardSchema.nullable(),
  subscriptions: z.array(subscriptionSchema),
});
export type Billing = z.infer<typeof billingSchema>;

/** What changing plan costs today. The backend does the proration. */
export const planPreviewSchema = z.object({
  /** The new plan for the rest of this billing period. */
  charge: cents,
  /** Unused time on the current plan. */
  credit: cents,
  periodStart: date,
  periodEnd: date,
  dueToday: cents,
  /** Left over when the credit is larger. Comes off later invoices. */
  creditLeft: cents,
  nextInvoice: z.object({ amount: cents, dueAt: date }),
});

/** Lets the browser hand a card to the payment processor, never to us. */
export const cardSetupSchema = z.object({
  provider: z.enum(["mock", "stripe"]),
  clientSecret: z.string(),
});

/** The filters on the invoice list. "due" also returns past due invoices. */
export const invoiceFilters = ["paid", "due", "refunded"] as const;
export const invoiceStatuses = ["paid", "due", "past-due", "refunded"] as const;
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
const invoicePartySchema = z.object({
  name: z.string(),
  addressLines: z.array(z.string()),
  email: z.string(),
});
export const invoiceDetailSchema = invoiceSchema.extend({
  dueAt: date,
  paidAt: date.nullable(),
  period: z.object({ from: date, to: date }).nullable(),
  card: z.object({ brand: z.string(), last4: z.string() }).nullable(),
  receiptNumber: z.string().nullable(),
  from: invoicePartySchema,
  billTo: invoicePartySchema,
  lines: z.array(
    z.object({
      title: z.string(),
      details: z.array(z.string()),
      quantity: z.number().int(),
      unitPrice: cents,
      amount: cents,
    }),
  ),
  subtotal: cents,
  total: cents,
  amountPaid: cents,
  amountDue: cents,
  history: z.array(z.object({ at: date, text: z.string() })),
});
export type InvoiceDetail = z.infer<typeof invoiceDetailSchema>;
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
      /** Only custom roles have one. */
      description: z.string().nullable(),
      isCustom: z.boolean(),
      permissions: z.array(z.enum(permissions)),
    }),
  ),
  /** The roles inside each product that can be given out here. */
  productRoles: z.object({ repyx: z.array(z.string()) }),
});
export type ProductAccess = z.infer<typeof productAccessSchema>;
export type Team = z.infer<typeof teamSchema>;
export type Member = Team["members"][number];
export type Role = Team["roles"][number];

export const securityRulesSchema = z.object({
  requireTwoStep: z.boolean(),
  /** From this moment on. Null when it is not required. */
  twoStepStartsAt: date.nullable(),
  googleSignIn: z.boolean(),
  sessionDays: z.number().int(),
  /** Null means people are never signed out for inactivity. */
  idleMinutes: z.number().int().nullable(),
});
export type SecurityRules = z.infer<typeof securityRulesSchema>;
/** `emailMissing` sends setup steps to everyone without two-step. */
export type SecurityRuleChanges = Partial<SecurityRules> & {
  emailMissing?: boolean;
};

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
    missing: z.array(
      z.object({ name: z.string(), email: z.string(), roleName: z.string() }),
    ),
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
