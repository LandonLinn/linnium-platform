"use client";

import type { Contact } from "@linnium/api-client/account";
import { Avatar, Button, Card, Skeleton, TextButton } from "@linnium/ui";
import { LockKeyhole, Mail } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useBusiness } from "@/components/business-provider";
import { Page } from "@/components/page";
import { pages } from "@/components/shell/nav";
import type { PagePath } from "@/lib/access";
import { endSentence } from "@/lib/format";
import { useContacts } from "@/lib/queries";

export const mailTo = (people: Contact[], subject: string) =>
  `mailto:${people.map(({ email }) => email).join(",")}?subject=${encodeURIComponent(subject)}`;

/** The people who can change things: the owner and admins. */
export function useManagers() {
  return useContacts().data?.contacts.filter(({ permissions }) =>
    permissions.includes("business.manage"),
  );
}

/** Rows with an Email link. */
export function ContactList({ people }: { people: Contact[] | undefined }) {
  const { business } = useBusiness();
  if (!people) {
    return (
      <div className="px-3.5 py-5">
        <Skeleton />
      </div>
    );
  }
  return (
    <ul className="divide-y divide-border text-left">
      {people.map((person) => (
        <li
          key={person.email}
          className="flex items-center gap-3 px-3.5 py-2.5 lg:px-5"
        >
          <Avatar name={person.name} />
          <div className="min-w-0 flex-1">
            <p className="text-body-small font-medium text-text-primary">
              {person.name}
            </p>
            <p className="text-caption text-text-secondary">
              {person.roleName}
            </p>
          </div>
          <TextButton asChild>
            <a href={mailTo([person], business.name)}>
              Email<span className="sr-only"> {person.name}</span>
              <Mail aria-hidden />
            </a>
          </TextButton>
        </li>
      ))}
    </ul>
  );
}

/** Opens an email to the owner and admins. */
export function SendRequest({ size }: { size?: "small" }) {
  const { business } = useBusiness();
  const people = useManagers();
  if (!people?.length) return null;
  return (
    <Button asChild size={size} variant="secondary">
      <a href={mailTo(people, `Request for ${business.name}`)}>
        Send a request
      </a>
    </Button>
  );
}

// TODO(copy): Figma only has the Team page seen by the Billing role.
const askFor: Partial<Record<PagePath, string>> = {
  "/team": "To add people or change roles, ask an owner or admin.",
  "/billing": "To see plans and invoices, ask an owner or admin.",
  "/business": "To see or change business details, ask an owner or admin.",
  "/locations": "To see or change locations, ask an owner or admin.",
};

/** Figma 46:4234. For a page opened from a direct link. */
export function PageGuard({
  page,
  children,
}: {
  page: PagePath;
  children: ReactNode;
}) {
  const { business, canSee } = useBusiness();
  const people = useManagers();
  if (canSee(page)) return children;
  const label = pages.find(({ href }) => href === page)?.label ?? "this page";
  const covers =
    business.roleName === "Billing"
      ? " It covers plans, payment and invoices."
      : "";
  const home = canSee("/billing")
    ? { href: "/billing", label: "Go to Billing" }
    : { href: "/", label: "Go to Overview" };
  return (
    <Page
      title={label}
      description={
        page === "/team"
          ? `People who can sign in to ${endSentence(business.name)}`
          : endSentence(business.name)
      }
      note="Pages you can’t use are hidden from your sidebar. This one opened from a direct link."
    >
      <Card className="flex flex-col items-center gap-4 px-4 py-10 text-center lg:py-14">
        <span className="flex size-12 items-center justify-center rounded-full bg-surface-subtle text-text-secondary">
          <LockKeyhole aria-hidden className="size-5" />
        </span>
        <div className="flex max-w-110 flex-col gap-1">
          <h2 className="text-section-title text-text-primary">
            You don’t have access to {label}
          </h2>
          <p className="text-body-small text-text-secondary">
            Your role is {business.roleName}.{covers} {askFor[page]}
          </p>
        </div>
        <div className="w-full max-w-105 rounded-lg border border-border">
          <ContactList people={people} />
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <SendRequest />
          <Button asChild>
            <Link href={home.href}>{home.label}</Link>
          </Button>
        </div>
      </Card>
    </Page>
  );
}
