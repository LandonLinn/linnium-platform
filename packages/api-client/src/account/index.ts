import { z } from "zod";
import { request } from "../client";
import {
  activitySchema,
  cardSetupSchema,
  contactsSchema,
  invoiceDetailSchema,
  planPreviewSchema,
  billingSchema,
  businessSchema,
  invoicesSchema,
  locationsSchema,
  meSchema,
  notificationsSchema,
  productsSchema,
  searchSchema,
  securityRulesSchema,
  securitySchema,
  teamSchema,
  type BusinessChanges,
  type Location,
  type LocationInput,
  type ProductAccess,
  type Role,
  type SecurityRuleChanges,
  type Subscription,
} from "./schemas";

export * from "./schemas";

type Params = Record<string, string | number | undefined>;

function withQuery(path: `/${string}`, params: Params): `/${string}` {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  return query.size ? `${path}?${query}` : path;
}

const business = (id: string, path = "") =>
  `/businesses/${encodeURIComponent(id)}${path}` as const;

export const getMe = (signal?: AbortSignal) =>
  request("/me", meSchema, { signal });

export const getBusiness = (id: string, signal?: AbortSignal) =>
  request(business(id), businessSchema, { signal });

/** Send only what changed. */
export const updateBusiness = (id: string, changes: BusinessChanges) =>
  request(business(id), businessSchema, { method: "PATCH", body: changes });

/** `image` is a PNG or SVG as a data URL. */
export const uploadLogo = (id: string, image: string) =>
  request(business(id, "/logo"), businessSchema, {
    method: "PUT",
    body: { image },
  });

export const getContacts = (id: string, signal?: AbortSignal) =>
  request(business(id, "/contacts"), contactsSchema, { signal });

/** Emails the new owner. Nothing changes until they accept. */
export const requestOwnershipTransfer = (id: string, memberId: string) =>
  request(
    business(id, "/ownership-transfers"),
    z.object({ expiresAt: z.iso.datetime() }),
    { method: "POST", body: { memberId } },
  );

/** `confirmName` is the business name, typed out. */
export const closeAccount = (id: string, confirmName: string) =>
  request(
    business(id, "/close"),
    z.object({ dataDeletedAt: z.iso.datetime() }),
    { method: "POST", body: { confirmName } },
  );

export const getProducts = (id: string, signal?: AbortSignal) =>
  request(business(id, "/products"), productsSchema, { signal });

export const updateProductEmails = (id: string, emailOnLaunch: boolean) =>
  request(
    business(id, "/products/emails"),
    z.object({ emailOnLaunch: z.boolean() }),
    { method: "PATCH", body: { emailOnLaunch } },
  );

export const getBilling = (id: string, signal?: AbortSignal) =>
  request(business(id, "/billing"), billingSchema, { signal });

type PlanChoice = Pick<Subscription, "planId" | "interval">;
const plan = (id: string, product: string, path = "") =>
  business(id, `/subscriptions/${product}${path}`);

export const previewPlan = (
  id: string,
  product: string,
  choice: PlanChoice,
  signal?: AbortSignal,
) =>
  request(withQuery(plan(id, product, "/preview"), choice), planPreviewSchema, {
    signal,
  });

export const changePlan = (id: string, product: string, choice: PlanChoice) =>
  request(plan(id, product), billingSchema, { method: "PATCH", body: choice });

/** It keeps working until the end of the period that is paid for. */
export const cancelSubscription = (
  id: string,
  product: string,
  reason: string | null,
) =>
  request(plan(id, product, "/cancellation"), billingSchema, {
    method: "POST",
    body: { reason },
  });

export const undoCancellation = (id: string, product: string) =>
  request(plan(id, product, "/cancellation"), billingSchema, {
    method: "DELETE",
  });

export const setUpCard = (id: string) =>
  request(business(id, "/payment-methods/setup"), cardSetupSchema, {
    method: "POST",
  });

/** `token` comes from the payment processor. Card numbers never reach us. */
export const saveCard = (
  id: string,
  card: { token: string; use: "default" | "backup" },
) =>
  request(business(id, "/payment-methods"), billingSchema, {
    method: "POST",
    body: card,
  });

export type InvoiceQuery = { status?: string; offset?: number; limit?: number };

export const getInvoices = (
  id: string,
  query: InvoiceQuery,
  signal?: AbortSignal,
) =>
  request(withQuery(business(id, "/invoices"), query), invoicesSchema, {
    signal,
  });

export const getInvoice = (
  id: string,
  invoiceId: string,
  signal?: AbortSignal,
) =>
  request(business(id, invoicePath(invoiceId)), invoiceDetailSchema, {
    signal,
  });

const invoicePath = (invoiceId: string) =>
  `/invoices/${encodeURIComponent(invoiceId)}`;

export const payInvoice = (id: string, invoiceId: string) =>
  request(business(id, `${invoicePath(invoiceId)}/pay`), billingSchema, {
    method: "POST",
  });

export const emailInvoice = (id: string, invoiceId: string) =>
  request(
    business(id, `${invoicePath(invoiceId)}/email`),
    z.object({ sentTo: z.string() }),
    { method: "POST" },
  );

export const invoicePdfUrl = (id: string, invoiceId: string) =>
  `/api${business(id, `${invoicePath(invoiceId)}/pdf`)}`;

/** Every invoice in one PDF. */
export const allInvoicesPdfUrl = (id: string) =>
  `/api${business(id, "/invoices.pdf")}`;

export const getTeam = (id: string, signal?: AbortSignal) =>
  request(business(id, "/team"), teamSchema, { signal });

const teamChange = (
  id: string,
  path: string,
  method: "POST" | "PATCH" | "DELETE",
  body?: unknown,
) => request(business(id, path), teamSchema, { method, body });

export const invitePeople = (
  id: string,
  invite: { emails: string[]; roleId: string; access: ProductAccess },
) => teamChange(id, "/invites", "POST", invite);

/** Sends a new link and starts the 7 days again. */
export const resendInvite = (id: string, inviteId: string) =>
  teamChange(id, `/invites/${encodeURIComponent(inviteId)}/resend`, "POST");

export const revokeInvite = (id: string, inviteId: string) =>
  teamChange(id, `/invites/${encodeURIComponent(inviteId)}`, "DELETE");

const memberPath = (memberId: string) =>
  `/members/${encodeURIComponent(memberId)}`;

export const updateMember = (
  id: string,
  memberId: string,
  changes: { roleId?: string; access?: ProductAccess },
) => teamChange(id, memberPath(memberId), "PATCH", changes);

export const removeMember = (id: string, memberId: string) =>
  teamChange(id, memberPath(memberId), "DELETE");

export const remindTwoStep = (id: string, memberId: string) =>
  request(
    business(id, `${memberPath(memberId)}/two-step-reminder`),
    z.object({ sentTo: z.string() }),
    { method: "POST" },
  );

export type RoleInput = Pick<Role, "name" | "description" | "permissions">;

export const createRole = (id: string, role: RoleInput) =>
  teamChange(id, "/roles", "POST", role);

export const updateRole = (id: string, roleId: string, role: RoleInput) =>
  teamChange(id, `/roles/${encodeURIComponent(roleId)}`, "PATCH", role);

/** Its people and invites move to Member. */
export const deleteRole = (id: string, roleId: string) =>
  teamChange(id, `/roles/${encodeURIComponent(roleId)}`, "DELETE");

export const getSecurity = (id: string, signal?: AbortSignal) =>
  request(business(id, "/security"), securitySchema, { signal });

export const updateSecurityRules = (id: string, changes: SecurityRuleChanges) =>
  request(business(id, "/security/rules"), securityRulesSchema, {
    method: "PATCH",
    body: changes,
  });

export const signOutSession = (id: string, sessionId: string) =>
  request(
    business(id, `/security/sessions/${encodeURIComponent(sessionId)}`),
    securitySchema,
    { method: "DELETE" },
  );

/** Everyone's sessions except the one making this call. */
export const signOutOtherSessions = (id: string) =>
  request(business(id, "/security/sessions/sign-out-others"), securitySchema, {
    method: "POST",
  });

/** A plain link, so the browser downloads the file. */
export const signInLogUrl = (id: string) =>
  `/api${business(id, "/security/sign-ins.csv")}`;

export type ActivityQuery = {
  q?: string;
  area?: string;
  person?: string;
  product?: string;
  /** Leave out for everything that is kept. */
  days?: string;
  limit?: number;
};

export const getActivity = (
  id: string,
  query: ActivityQuery & { cursor?: string },
  signal?: AbortSignal,
) =>
  request(withQuery(business(id, "/activity"), query), activitySchema, {
    signal,
  });

export const activityCsvUrl = (id: string, query: ActivityQuery) =>
  `/api${withQuery(business(id, "/activity.csv"), query)}`;

export const getLocations = (id: string, signal?: AbortSignal) =>
  request(business(id, "/locations"), locationsSchema, { signal });

export const addLocation = (id: string, location: LocationInput) =>
  request(business(id, "/locations"), locationsSchema, {
    method: "POST",
    body: location,
  });

/** `isMain: true` takes it away from the location that had it. */
export const updateLocation = (
  id: string,
  locationId: string,
  changes: Partial<Omit<Location, "id">>,
) =>
  request(
    business(id, `/locations/${encodeURIComponent(locationId)}`),
    locationsSchema,
    { method: "PATCH", body: changes },
  );

export const getNotifications = (id: string, signal?: AbortSignal) =>
  request(business(id, "/notifications"), notificationsSchema, { signal });

export const markNotificationsRead = (id: string) =>
  request(business(id, "/notifications/read"), notificationsSchema, {
    method: "POST",
  });

export const search = (id: string, q: string, signal?: AbortSignal) =>
  request(withQuery(business(id, "/search"), { q }), searchSchema, { signal });
