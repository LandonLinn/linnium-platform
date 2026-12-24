"use client";

import {
  signOutOtherSessions,
  updateSecurityRules,
} from "@linnium/api-client/account";
import { appConfig } from "@linnium/config/app-config";
import { Avatar, Badge, Checkbox, Field, Select, useToast } from "@linnium/ui";
import { ShieldCheck } from "lucide-react";
import { useId, useState } from "react";
import { useBusiness } from "@/components/business-provider";
import { plural } from "@/lib/format";
import { keys, useSecurity } from "@/lib/queries";
import { useCenteredDialogs } from "@/lib/use-desktop";
import { useSave } from "@/lib/use-save";
import { ConfirmDialog } from "./form-dialog";

const DAY = 86_400_000;
const { twoStepStartDayChoices, twoStepStartDays } = appConfig.security;

/** Figma 18:970 and 59:2043 */
export function RequireTwoStepDialog({ close }: { close: () => void }) {
  const { me, business, dates } = useBusiness();
  const centered = useCenteredDialogs();
  const toast = useToast();
  const checkId = useId();
  const missing = useSecurity().data?.twoStepCoverage.missing ?? [];
  const [days, setDays] = useState<number>(twoStepStartDays);
  const [emailThem, setEmailThem] = useState(true);
  const startsAt = (count: number) =>
    new Date(Date.parse(me.now) + count * DAY).toISOString();
  const save = useSave({
    save: (id) =>
      updateSecurityRules(id, {
        requireTwoStep: true,
        twoStepStartsAt: startsAt(missing.length ? days : 0),
        emailMissing: missing.length > 0 && emailThem,
      }),
    onSaved: () => {
      close();
      // TODO(copy): no toast is drawn for this.
      toast({
        title: "Two-step is now required",
        detail:
          missing.length && days
            ? `It starts on ${dates.date(startsAt(days))}. Logged in Activity.`
            : "Logged in Activity.",
      });
    },
  });
  const only = missing.length === 1 ? missing[0]!.name.split(" ")[0]! : null;
  const who = only ?? "they";
  // TODO(copy): Figma only shows one person and 7 days.
  const effect = only
    ? `Until then, ${only} sees a reminder at each sign-in. After that, ${only} can’t open any product until two-step is set up.`
    : "Until then, they see a reminder at each sign-in. After that, they can’t open any product until two-step is set up.";

  return (
    <ConfirmDialog
      title="Require two-step verification?"
      description={`Everyone at ${business.name} will need ${centered ? "two-step" : "it"} to sign in to any Linnium product.`}
      leading="neutral"
      icon={ShieldCheck}
      what="the rule"
      error={save.error}
      pending={save.isPending}
      onSubmit={() => save.mutate(undefined)}
      submit="Require two-step"
      hint="This change is logged in Activity."
    >
      {missing.length > 0 && (
        <>
          <div className="flex flex-col gap-2">
            <h3 className="text-body-small font-medium text-text-primary max-md:sr-only">
              {plural(missing.length, "person", "people")} still{" "}
              {missing.length === 1 ? "needs" : "need"} to set it up
            </h3>
            <ul className="divide-y divide-border rounded-lg border border-border">
              {missing.map((person) => (
                <li
                  key={person.email}
                  className="flex items-center gap-3 px-3.5 py-2.5"
                >
                  <Avatar name={person.name} />
                  <div className="min-w-0 flex-1">
                    <p className="text-body-small font-medium text-text-primary">
                      {person.name}
                    </p>
                    <p className="truncate text-caption text-text-secondary">
                      {centered ? (
                        <>
                          {person.email} &nbsp;·&nbsp; {person.roleName}
                        </>
                      ) : (
                        "Hasn’t set it up yet"
                      )}
                    </p>
                  </div>
                  <Badge tone="warning">Not set up</Badge>
                </li>
              ))}
            </ul>
          </div>
          <Field
            label="When it takes effect"
            helper={
              days === 0
                ? `Right away, ${who} can’t open any product until two-step is set up.`
                : centered
                  ? effect
                  : effect.split(". ")[0] + "."
            }
          >
            <Select
              value={String(days)}
              onValueChange={(value) => setDays(Number(value))}
              options={twoStepStartDayChoices.map((count) => ({
                value: String(count),
                label: count
                  ? `In ${plural(count, "day")}, on ${dates.date(startsAt(count))}`
                  : "Right away",
              }))}
            />
          </Field>
          <div className="flex items-center gap-2.5">
            <Checkbox
              id={checkId}
              checked={emailThem}
              onCheckedChange={(next) => setEmailThem(next === true)}
            />
            <label
              htmlFor={checkId}
              className="cursor-pointer text-body-small text-text-primary"
            >
              Email {only ?? "them"} setup steps now
            </label>
          </div>
        </>
      )}
    </ConfirmDialog>
  );
}

export function SignOutOthersDialog({ close }: { close: () => void }) {
  const toast = useToast();
  const sessions = useSecurity().data?.sessions ?? [];
  const others = sessions.filter(({ isCurrent }) => !isCurrent);
  const people = new Set(others.map(({ person }) => person)).size;
  const save = useSave({
    save: signOutOtherSessions,
    into: keys.security,
    onSaved: () => {
      close();
      toast({
        title: "All other sessions are signed out",
        detail: "Logged in Activity.",
      });
    },
  });
  // TODO(copy): this confirm is not drawn. It is here because the button also
  // signs out other people, such as a front desk iPad.
  return (
    <ConfirmDialog
      title="Sign out all other sessions?"
      description={`${plural(others.length, "device")} used by ${plural(people, "person", "people")} will need to sign in again. This device stays signed in.`}
      leading="warning"
      what="the change"
      error={save.error}
      pending={save.isPending}
      disabled={others.length === 0}
      onSubmit={() => save.mutate(undefined)}
      submit="Sign out others"
      danger
    />
  );
}
