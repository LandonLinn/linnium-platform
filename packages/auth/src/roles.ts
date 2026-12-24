// Safe to import in the browser. Hiding a button is not security: the backend
// enforces every permission.

/** What a person can do in one business. The backend decides it per business. */
export const accountRoles = ["owner", "admin", "billing", "member"] as const;
export type AccountRole = (typeof accountRoles)[number];

/** Cognito groups for Linnium staff (LA-05), spelled as Cognito has them. */
export const staffRoles = [
  "Owner",
  "Marketing",
  "Developer",
  "Support",
] as const;
export type StaffRole = (typeof staffRoles)[number];
