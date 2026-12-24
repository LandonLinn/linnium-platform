"use client";

import {
  signInLogUrl,
  signOutSession,
  updateSecurityRules,
  type Security,
  type SecurityRuleChanges,
  type SecurityRules,
} from "@linnium/api-client/account";
import { appConfig } from "@linnium/config/app-config";
import {
  Avatar,
  Badge,
  Button,
  Card,
  cn,
  Select,
  Switch,
  Table,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TextButton,
  useToast,
  type BadgeTone,
} from "@linnium/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ChevronRight,
  Download,
  Laptop,
  Smartphone,
  Tablet,
  type LucideIcon,
} from "lucide-react";
import { useId, type ReactNode } from "react";
import { useBusiness } from "@/components/business-provider";
import { useOpenDialog } from "@/components/dialogs/provider";
import { ExternalLink } from "@/components/external";
import { Page } from "@/components/page";
import {
  Async,
  Facts,
  FactsSkeleton,
  RowsSkeleton,
  Section,
  SectionLink,
} from "@/components/section";
import { endSentence, plural } from "@/lib/format";
import { links } from "@/lib/links";
import { keys, useSecurity } from "@/lib/queries";
import { useSaveFailed } from "@/lib/save-failed";
import { useDesktop } from "@/lib/use-desktop";
import { useSave } from "@/lib/use-save";

export function SecurityPage() {
  const { business, can } = useBusiness();
  const desktop = useDesktop();
  const query = useSecurity();
  const canDownload = can("security.manage");
  const log = (
    <a href={signInLogUrl(business.id)} download>
      <Download aria-hidden />
      Download sign-in log
    </a>
  );
  return (
    <Page
      title="Security"
      description={`How people sign in to ${endSentence(business.name)} These settings cover every Linnium product.`}
      actions={
        desktop &&
        canDownload && (
          <Button asChild variant="secondary">
            {log}
          </Button>
        )
      }
      note="Every sign-in and security change is listed in Activity, with who made it."
    >
      <Async
        query={query}
        label="security settings"
        loading={
          <div className="flex flex-col gap-4 lg:gap-5">
            <Card>
              <FactsSkeleton
                labels={[
                  "Two-step coverage",
                  "Your sign-in",
                  "Active sessions",
                  "Last security change",
                ]}
              />
            </Card>
            <Card>
              <RowsSkeleton rows={5} />
            </Card>
          </div>
        }
      >
        {(data) => (
          <>
            <Summary data={data} />
            <div className="grid gap-4 lg:grid-cols-2">
              <YourSignIn me={data.me} />
              <Rules data={data} />
            </div>
            <Sessions sessions={data.sessions} />
            <RecentSignIns
              signIns={data.recentSignIns}
              footer={
                !desktop &&
                canDownload && <TextButton asChild>{log}</TextButton>
              }
            />
          </>
        )}
      </Async>
    </Page>
  );
}

function Summary({ data }: { data: Security }) {
  const { dates } = useBusiness();
  const desktop = useDesktop();
  const { me, sessions, twoStepCoverage: coverage, lastChange } = data;
  const people = new Set(sessions.map(({ person }) => person)).size;
  const missing = coverage.total - coverage.on;
  const passkeys = me.passkeys.length
    ? ` and ${plural(me.passkeys.length, "passkey")}`
    : "";
  return (
    <Card aria-label="Summary">
      <Facts
        facts={[
          {
            label: desktop ? "Two-step coverage" : "Two-step",
            value: `${coverage.on} of ${coverage.total}`,
            caption: desktop && "people have it on",
            badge: missing > 0 && (
              <Badge tone="warning">{missing} missing</Badge>
            ),
          },
          {
            label: "Your sign-in",
            value: me.twoStep ? "Protected" : "Two-step off",
            caption: me.twoStep
              ? `${desktop ? "Two-step on" : "Two-step"}${passkeys}`
              : undefined,
          },
          {
            label: "Active sessions",
            value: sessions.length,
            caption: `Across ${plural(people, "person", "people")}`,
          },
          {
            label: desktop ? "Last security change" : "Last change",
            value: lastChange ? dates.shortDate(lastChange.at) : "None yet",
            caption: desktop ? lastChange?.summary : lastChange?.shortSummary,
          },
        ]}
      />
    </Card>
  );
}

function SettingRow({
  title,
  detail,
  detailTone,
  titleId,
  badge,
  children,
}: {
  title: ReactNode;
  detail: ReactNode;
  detailTone?: "warning";
  titleId?: string;
  /** Beside the title on mobile, before the action on desktop. */
  badge?: ReactNode;
  children: ReactNode;
}) {
  const desktop = useDesktop();
  return (
    <div className="flex items-center gap-3 border-t border-border px-3.5 py-3 first:border-t-0 lg:px-5">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <h3
            id={titleId}
            className="text-body-small font-medium text-text-primary"
          >
            {title}
          </h3>
          {!desktop && badge}
        </div>
        <p
          className={cn(
            "text-caption lg:text-body-small",
            detailTone === "warning" ? "text-warning" : "text-text-secondary",
          )}
        >
          {detail}
        </p>
      </div>
      {desktop && badge}
      {children}
    </div>
  );
}

function YourSignIn({ me }: { me: Security["me"] }) {
  const { me: person, dates } = useBusiness();
  const desktop = useDesktop();

  // These screens are not designed yet, so the buttons stay hidden until
  // there is somewhere to go (docs/open-items.md).
  const action = (label: string, what: string) =>
    links.signInSettings && (
      <TextButton asChild className="shrink-0">
        <ExternalLink
          href={links.signInSettings}
          aria-label={desktop ? undefined : what}
        >
          {desktop ? label : <ChevronRight aria-hidden />}
        </ExternalLink>
      </TextButton>
    );
  return (
    <Section
      title="Your sign-in"
      subtitle={`How you, ${person.name.split(" ")[0]}, sign in. Each person manages their own.`}
      mobileSubtitle="Each person manages their own."
      footer={
        desktop && "One sign-in works for Repyx and every Linnium product."
      }
    >
      <SettingRow
        title="Email"
        detail={person.email}
        badge={me.emailVerified && <Badge tone="success">Verified</Badge>}
      >
        {action("Change", "Change email")}
      </SettingRow>
      <SettingRow
        title="Password"
        detail={`Last changed ${dates.date(me.passwordChangedAt)}`}
      >
        {action("Change", "Change password")}
      </SettingRow>
      <SettingRow
        title="Two-step verification"
        detail={me.twoStep ? "Authenticator app" : "Not set up"}
        badge={
          <Badge tone={me.twoStep ? "success" : "warning"}>
            {me.twoStep ? "On" : "Off"}
          </Badge>
        }
      >
        {action("Manage", "Manage two-step verification")}
      </SettingRow>
      <SettingRow
        title="Passkeys"
        detail={
          me.passkeys.length
            ? new Intl.ListFormat("en-US").format(me.passkeys)
            : "None yet"
        }
      >
        {action("Add passkey", "Add passkey")}
      </SettingRow>
      <SettingRow
        title="Backup codes"
        detail={`${me.backupCodesLeft} of ${me.backupCodesTotal} left`}
      >
        {action("View codes", "View backup codes")}
      </SettingRow>
    </Section>
  );
}

const { sessionDayChoices, idleMinuteChoices } = appConfig.security;

function withCurrent(choices: readonly number[], current: number | null) {
  const all = new Set(current === null ? choices : [...choices, current]);
  return [...all].sort((a, b) => a - b);
}

function Rules({ data }: { data: Security }) {
  const { business, can } = useBusiness();
  const desktop = useDesktop();
  const openDialog = useOpenDialog();
  const queryClient = useQueryClient();
  const saveFailed = useSaveFailed();
  const id = useId();
  const locked = !can("security.manage");
  const key = keys.security(business.id);

  const setRules = (rules: SecurityRules) =>
    queryClient.setQueryData<Security>(key, (old) => old && { ...old, rules });

  const save = useMutation({
    mutationFn: ({ changes }: { changes: SecurityRuleChanges; what: string }) =>
      updateSecurityRules(business.id, changes),
    onMutate: async ({ changes }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = data.rules;
      const next: SecurityRules & SecurityRuleChanges = {
        ...before,
        ...changes,
      };
      delete next.emailMissing;
      setRules(next);
      return before;
    },
    onSuccess: setRules,
    onError: (_, variables, before) => {
      if (before) setRules(before);
      saveFailed(variables.what, () => save.mutate(variables));
    },
  });
  const { rules, twoStepCoverage: coverage } = data;
  const missing = coverage.missing.length;
  const names = new Intl.ListFormat("en-US").format(
    coverage.missing.map(({ name }) => name),
  );

  return (
    <Section
      title="Rules for everyone"
      subtitle="Owners, admins and roles with security access can change these."
      footer={
        desktop &&
        "Changes apply to every Linnium product and are logged in Activity."
      }
    >
      <SettingRow
        titleId={`${id}-two-step`}
        title="Require two-step verification"
        detailTone={missing ? "warning" : undefined}
        detail={
          missing === 0
            ? "Everyone has it set up."
            : desktop
              ? `${plural(missing, "person", "people")} ${missing === 1 ? "hasn’t" : "haven’t"} set it up yet: ${names}.`
              : `${names} ${missing === 1 ? "hasn’t" : "haven’t"} set it up yet.`
        }
      >
        <Switch
          aria-labelledby={`${id}-two-step`}
          checked={rules.requireTwoStep}
          disabled={locked || save.isPending}
          onCheckedChange={(on) =>
            on
              ? openDialog({ name: "require-two-step" })
              : save.mutate({
                  changes: { requireTwoStep: false },
                  what: "the two-step rule",
                })
          }
        />
      </SettingRow>
      <SettingRow
        titleId={`${id}-google`}
        title="Sign in with Google"
        detail={
          desktop
            ? "Let people use their Google account instead of a password."
            : "Use a Google account instead of a password."
        }
      >
        <Switch
          aria-labelledby={`${id}-google`}
          checked={rules.googleSignIn}
          disabled={locked || save.isPending}
          onCheckedChange={(googleSignIn) =>
            save.mutate({ changes: { googleSignIn }, what: "Google sign-in" })
          }
        />
      </SettingRow>
      <SettingRow
        title="Stay signed in for"
        detail={
          desktop
            ? "After this, people sign in again on that device."
            : "Then sign in again on that device."
        }
      >
        <Select
          size="compact"
          className="max-lg:border-transparent max-lg:pr-0 max-lg:text-text-secondary"
          label="Stay signed in for"
          disabled={locked || save.isPending}
          value={String(rules.sessionDays)}
          onValueChange={(value) =>
            save.mutate({
              changes: { sessionDays: Number(value) },
              what: "the sign-in length",
            })
          }
          options={withCurrent(sessionDayChoices, rules.sessionDays).map(
            (days) => ({ value: String(days), label: plural(days, "day") }),
          )}
        />
      </SettingRow>
      <SettingRow
        title="Sign out after inactivity"
        detail={
          desktop
            ? "Useful for shared front desk computers."
            : "Useful for shared front desk devices."
        }
      >
        <Select
          size="compact"
          className="max-lg:border-transparent max-lg:pr-0 max-lg:text-text-secondary"
          label="Sign out after inactivity"
          disabled={locked || save.isPending}
          value={String(rules.idleMinutes ?? "off")}
          onValueChange={(value) =>
            save.mutate({
              changes: { idleMinutes: value === "off" ? null : Number(value) },
              what: "the inactivity limit",
            })
          }
          options={[
            { value: "off", label: "Off" },
            ...withCurrent(idleMinuteChoices, rules.idleMinutes).map(
              (minutes) => ({
                value: String(minutes),
                label: plural(minutes, "minute"),
              }),
            ),
          ]}
        />
      </SettingRow>
    </Section>
  );
}

const deviceIcons: Record<
  Security["sessions"][number]["deviceType"],
  LucideIcon
> = { computer: Laptop, phone: Smartphone, tablet: Tablet };

function Sessions({ sessions }: { sessions: Security["sessions"] }) {
  const { dates } = useBusiness();
  const desktop = useDesktop();
  const openDialog = useOpenDialog();
  const toast = useToast();
  const saveFailed = useSaveFailed();
  const end = useSave({ save: signOutSession, into: keys.security });
  const endSession = (session: Security["sessions"][number]) =>
    end.mutate(session.id, {
      onError: () => saveFailed("the change", () => endSession(session)),
      onSuccess: () =>
        // TODO(copy): no toast is drawn for this.
        toast({
          title: `${session.device} is signed out`,
          detail: "Logged in Activity.",
        }),
    });
  const what = "Sign out all other sessions";
  const askOthers = () => openDialog({ name: "sign-out-others" });
  const several = sessions.length > 1;
  const active = (at: string | null) =>
    at ? (
      dates.ago(at)
    ) : (
      <span className="font-medium text-success">Active now</span>
    );
  const tile = (session: Security["sessions"][number]) => {
    const Icon = deviceIcons[session.deviceType];
    return (
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-subtle text-text-secondary lg:size-9">
        <Icon aria-hidden className="size-5" />
      </span>
    );
  };
  const signOut = (session: Security["sessions"][number]) =>
    !session.isCurrent && (
      <Button
        size="small"
        variant="ghost"
        disabled={end.isPending}
        onClick={() => endSession(session)}
      >
        Sign out
        <span className="sr-only">
          {" "}
          {session.person} on {session.device}
        </span>
      </Button>
    );
  const current = (
    <Badge tone="info" dot={false}>
      This device
    </Badge>
  );
  return (
    <Section
      title="Active sessions"
      count={desktop ? sessions.length : undefined}
      action={
        several && (
          <Button size="small" variant="secondary" onClick={askOthers}>
            {what}
          </Button>
        )
      }
      mobileAction={
        several && <TextButton onClick={askOthers}>Sign out others</TextButton>
      }
    >
      {desktop ? (
        <Table>
          <TableHeader>
            <tr>
              <TableHead>Device</TableHead>
              <TableHead className="w-50">Person</TableHead>
              <TableHead className="w-42.5">Location</TableHead>
              <TableHead className="w-37.5">Last active</TableHead>
              <TableHead className="w-27.5">
                <span className="sr-only">Actions</span>
              </TableHead>
            </tr>
          </TableHeader>
          <tbody>
            {sessions.map((session) => (
              <TableRow key={session.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    {tile(session)}
                    <div>
                      <p className="flex items-center gap-2 font-medium">
                        {session.device}
                        {session.isCurrent && current}
                      </p>
                      <p className="text-caption text-text-secondary">
                        {session.usedFor}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <span className="flex items-center gap-2">
                    <Avatar name={session.person} size="small" />
                    {session.person}
                  </span>
                </TableCell>
                <TableCell className="text-text-secondary">
                  {session.location}
                </TableCell>
                <TableCell className="text-text-secondary">
                  {active(session.lastActiveAt)}
                </TableCell>
                <TableCell className="text-right">{signOut(session)}</TableCell>
              </TableRow>
            ))}
          </tbody>
        </Table>
      ) : (
        <ul>
          {sessions.map((session) => (
            <li
              key={session.id}
              className="flex items-center gap-3 border-t border-border px-3.5 py-3 first:border-t-0"
            >
              {tile(session)}
              <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-caption text-text-secondary">
                <p className="flex flex-wrap items-center gap-2 text-body-small font-medium text-text-primary">
                  {session.device}
                  {session.isCurrent && current}
                </p>
                <p>
                  {session.person} &nbsp;·&nbsp; {session.location}
                </p>
                <p>{active(session.lastActiveAt)}</p>
              </div>
              {signOut(session)}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

type SignIn = Security["recentSignIns"][number];

const signInLooks: Record<SignIn["type"], [string, BadgeTone]> = {
  "signed-in": ["Signed in", "success"],
  "new-device": ["New device", "info"],
  failed: ["Failed sign-in", "error"],
  "two-step-on": ["Two-step on", "neutral"],
};

function describeSignIn(entry: SignIn, desktop: boolean) {
  if (entry.type === "two-step-on") {
    return desktop
      ? `${entry.person} turned on two-step verification`
      : `${entry.person} turned it on`;
  }
  const middle =
    entry.type === "failed"
      ? desktop
        ? `Wrong password, ${entry.attempts === 1 ? "1 try" : `${entry.attempts} tries`}`
        : plural(entry.attempts ?? 1, "wrong password")
      : entry.device;
  return [entry.person, middle, desktop && entry.location]
    .filter(Boolean)
    .join(" \u00a0·\u00a0 ");
}

function RecentSignIns({
  signIns,
  footer,
}: {
  signIns: SignIn[];
  footer: ReactNode;
}) {
  const { dates } = useBusiness();
  const desktop = useDesktop();
  return (
    <Section
      title="Recent sign-ins"
      footer={footer}
      action={
        <SectionLink href="/activity?area=security">
          View all in Activity
        </SectionLink>
      }
      mobileAction={
        <SectionLink href="/activity?area=security" chevron={false}>
          View all
        </SectionLink>
      }
    >
      {signIns.length === 0 ? (
        <p className="px-5 py-8 text-center text-body-small text-text-secondary">
          {/* TODO(copy): no empty state is designed for this card. */}
          No sign-ins yet.
        </p>
      ) : (
        <ul>
          {signIns.map((entry) => {
            const [label, tone] = signInLooks[entry.type];
            return (
              <li
                key={entry.id}
                className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-border px-3.5 py-3 first:border-t-0 lg:flex-nowrap lg:px-5"
              >
                <span className="max-lg:flex-1 lg:w-32 lg:shrink-0">
                  <Badge tone={tone} dot={tone === "info" ? false : undefined}>
                    {label}
                  </Badge>
                </span>
                <p className="min-w-0 text-body-small text-text-primary max-lg:order-last max-lg:w-full lg:flex-1">
                  {describeSignIn(entry, desktop)}
                </p>
                <time
                  dateTime={entry.at}
                  className="shrink-0 text-caption text-text-secondary"
                >
                  {desktop || dates.relativeDay(entry.at)
                    ? dates.when(entry.at)
                    : dates.shortDate(entry.at)}
                </time>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}
