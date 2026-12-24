"use client";

import {
  updateProductEmails,
  type Products as ProductsData,
} from "@linnium/api-client/account";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Logo,
  RepyxMark,
  Skeleton,
  Switch,
  TextButton,
} from "@linnium/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, MapPin, Plus, SlidersHorizontal } from "lucide-react";
import { useId, type ReactNode } from "react";
import { useBusiness } from "@/components/business-provider";
import { ExternalLink } from "@/components/external";
import { Page } from "@/components/page";
import {
  Async,
  Facts,
  RowsSkeleton,
  Section,
  SectionLink,
} from "@/components/section";
import { SubscriptionBadge } from "@/components/status";
import { money } from "@/lib/format";
import { hostOf, links } from "@/lib/links";
import { planCopy, planName } from "@/lib/plan-copy";
import { keys, useLocations, useProducts, useTeam } from "@/lib/queries";
import { useSaveFailed } from "@/lib/save-failed";
import { useTodo } from "@/lib/todo";
import { useDesktop } from "@/lib/use-desktop";

type Product = ProductsData["products"][number];

export function Products() {
  const { business } = useBusiness();
  const desktop = useDesktop();
  const todo = useTodo();
  const query = useProducts();
  return (
    <Page
      title="Products"
      description={
        desktop
          ? `The Linnium products ${business.name} uses. One sign-in, one bill and one team list across all of them.`
          : `The Linnium products ${business.name} uses. One sign-in, one bill and one team list.`
      }
      actions={
        desktop && (
          <Button
            variant="secondary"
            onClick={todo("System status", "needs a link")}
          >
            <ArrowUpRight aria-hidden />
            System status
          </Button>
        )
      }
      note="Product settings, like classes, members and member payments, live inside each product."
      noteIcon={desktop ? undefined : SlidersHorizontal}
    >
      <Async
        query={query}
        label="your products"
        loading={
          <Card>
            <RowsSkeleton rows={6} />
          </Card>
        }
      >
        {(data) => (
          <>
            {data.products.map((product) => (
              <RepyxDetails
                key={product.subscription.product}
                product={product}
              />
            ))}
            <div className="flex flex-col gap-4 lg:flex-row">
              <Updates updates={data.products[0]?.updates ?? []} />
              <MoreFromLinnium emailOnLaunch={data.emailOnLaunch} />
            </div>
          </>
        )}
      </Async>
    </Page>
  );
}

function RepyxDetails({
  product: { subscription, operational },
}: {
  product: Product;
}) {
  const { can, dates } = useBusiness();
  const desktop = useDesktop();
  const todo = useTodo();
  const team = useTeam().data;
  const withAccess = team?.members.filter(({ access }) => access).length;
  const openRepyx = (
    <ExternalLink href={links.repyx}>
      <ArrowUpRight aria-hidden />
      Open Repyx
    </ExternalLink>
  );
  const plan = {
    label: "Plan",
    value: planName(subscription.planId),
    caption:
      subscription.interval === "month" ? "Billed monthly" : "Billed yearly",
  };
  const locations = {
    label: "Locations",
    value: subscription.locationCount,
    caption: planCopy.locationPrice(subscription),
  };
  const access = {
    label: "People with access",
    value: team ? (
      `${withAccess} of ${team.members.length}`
    ) : (
      <Skeleton className="my-1.5 w-15" />
    ),
    caption: planCopy.access,
  };
  const renews = {
    label: "Renews",
    value: dates.date(subscription.renewsAt),
    caption: `${money(subscription.total)} ${desktop ? "per" : "a"} ${subscription.interval}`,
  };
  return (
    <Card aria-label="Repyx">
      <div className="flex items-center gap-3 bg-repyx-ink px-4 py-3.5 lg:gap-4 lg:px-5 lg:py-4">
        <RepyxMark />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <h2 className="text-card-title text-text-on-dark lg:text-section-title">
              Repyx
            </h2>
            {desktop && <SubscriptionBadge status={subscription.status} />}
          </div>
          <p className="truncate text-body-small text-text-on-dark-muted">
            {desktop && <>Gym and studio management &nbsp;·&nbsp; </>}
            {hostOf(links.repyx)}
          </p>
        </div>
        {desktop ? (
          <Button asChild variant="secondary" className="on-dark">
            {openRepyx}
          </Button>
        ) : (
          <SubscriptionBadge status={subscription.status} />
        )}
      </div>
      <Facts
        size="medium"
        className="border-b border-border"
        facts={
          desktop
            ? [plan, locations, access, renews]
            : [plan, renews, locations, access]
        }
      />
      {!desktop && (
        <div className="border-b border-border px-3.5 py-3">
          <Button asChild className="w-full">
            {openRepyx}
          </Button>
        </div>
      )}
      <div className="grid lg:grid-cols-2">
        <LocationsUsing subscription={subscription} />
        <WhoCanOpen />
      </div>
      <div className="flex flex-col gap-2.5 border-t border-border bg-surface-subtle px-3.5 py-3 lg:flex-row lg:items-center lg:px-5">
        {operational !== null && (
          <p className="flex min-w-0 flex-1 items-center gap-2 text-body-small text-text-secondary">
            {operational ? (
              <>
                <Badge tone="success">Operational</Badge>
                All systems normal
              </>
            ) : (
              // TODO(copy): no "something is down" text is designed.
              <Badge tone="warning">Having problems</Badge>
            )}
          </p>
        )}
        <div className="flex items-center gap-4 lg:ml-auto">
          {can("billing.view") && (
            <SectionLink href="/billing" chevron={false}>
              Change plan
            </SectionLink>
          )}
          {can("account.own") && (
            <TextButton onClick={todo("Export your data", "needs a design")}>
              {desktop ? "Export your data" : "Export data"}
            </TextButton>
          )}
          <TextButton asChild>
            <ExternalLink href={links.helpCenter}>
              {desktop ? "Help center" : "Help"}
              <ArrowUpRight aria-hidden />
            </ExternalLink>
          </TextButton>
        </div>
      </div>
    </Card>
  );
}

function Half({
  title,
  href,
  link,
  children,
}: {
  title: string;
  href: string;
  link: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 border-border px-3.5 py-3.5 not-first:border-t lg:px-5 lg:not-first:border-t-0 lg:not-first:border-l">
      <div className="flex items-center justify-between">
        <h3 className="text-body-small font-medium text-text-primary">
          {title}
        </h3>
        <SectionLink href={href}>{link}</SectionLink>
      </div>
      {children}
    </div>
  );
}

const line =
  "flex items-center gap-3 border-border py-2 lg:border-b lg:py-3 lg:last:border-b-0";

function LocationsUsing({
  subscription,
}: {
  subscription: Product["subscription"];
}) {
  const { can } = useBusiness();
  const desktop = useDesktop();
  const todo = useTodo();
  const query = useLocations();
  return (
    <Half
      title="Locations using Repyx"
      href="/locations"
      link={desktop ? "Manage locations" : "Manage"}
    >
      <Async
        query={query}
        label="locations"
        loading={<RowsSkeleton rows={2} />}
      >
        {({ locations }) => (
          <ul>
            {locations
              .filter(({ products }) => products.includes("repyx"))
              .map((location) => (
                <li key={location.id} className={line}>
                  <span className="flex size-9 shrink-0 items-center justify-center text-text-secondary max-lg:size-8">
                    <MapPin aria-hidden className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-body-small font-medium text-text-primary">
                      {location.name}
                    </p>
                    <p className="text-caption text-text-secondary">
                      {location.isMain && (
                        <>{desktop ? "Main location" : "Main"} &nbsp;·&nbsp; </>
                      )}
                      {location.street}, {location.city}
                    </p>
                  </div>
                </li>
              ))}
            {can("billing.manage") && (
              <li className={line}>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-dashed border-border-strong text-text-secondary max-lg:size-8">
                  <Plus aria-hidden className="size-5" />
                </span>
                <p className="min-w-0 flex-1 text-body-small text-text-secondary">
                  {planCopy.addLocation(subscription)}
                </p>
                <TextButton onClick={todo("Add location")}>
                  {desktop ? "Add location" : "Add"}
                </TextButton>
              </li>
            )}
          </ul>
        )}
      </Async>
    </Half>
  );
}

function WhoCanOpen() {
  const desktop = useDesktop();
  const query = useTeam();
  return (
    <Half
      title="Who can open Repyx"
      href="/team"
      link={desktop ? "Manage access" : "Manage"}
    >
      <Async
        query={query}
        label="people with access"
        loading={<RowsSkeleton rows={3} avatar />}
      >
        {({ members, invites }) => {
          const without = members
            .filter(({ access }) => !access)
            .map(({ name }) => name);
          const waiting = invites.flatMap((invite) =>
            invite.access
              ? [
                  desktop
                    ? `${invite.name ?? invite.email} will get it as ${invite.access.roleName} when the invite is accepted.`
                    : `${invite.name ?? invite.email} gets ${invite.access.roleName} when the invite is accepted.`,
                ]
              : [],
          );
          const names = new Intl.ListFormat("en-US").format(without);
          const verb = desktop
            ? without.length === 1
              ? "doesn’t have access"
              : "don’t have access"
            : without.length === 1
              ? "has no access"
              : "have no access";
          return (
            <>
              <ul>
                {members.map(
                  (member) =>
                    member.access && (
                      <li
                        key={member.id}
                        className="flex items-center gap-3 border-border py-1.5 lg:border-b lg:py-2.5"
                      >
                        <Avatar
                          name={member.name}
                          size={desktop ? "medium" : "small"}
                        />
                        <span className="min-w-0 flex-1 truncate text-body-small font-medium text-text-primary">
                          {member.name}
                        </span>
                        <span className="text-body-small text-text-secondary">
                          {desktop && "as "}
                          {member.access.roleName}
                        </span>
                      </li>
                    ),
                )}
              </ul>
              {(without.length > 0 || waiting.length > 0) && (
                <p className="pt-2 text-caption text-text-secondary lg:pt-2.5">
                  {without.length > 0 && `${names} ${verb}. `}
                  {waiting.join(" ")}
                </p>
              )}
            </>
          );
        }}
      </Async>
    </Half>
  );
}

function Updates({ updates }: { updates: Product["updates"] }) {
  const { dates } = useBusiness();
  const desktop = useDesktop();
  const todo = useTodo();
  return (
    <Section
      title="What’s new in Repyx"
      className="lg:flex-1"
      action={
        <TextButton onClick={todo("What’s new in Repyx", "needs a link")}>
          {desktop ? "All updates" : "All"}
          <ArrowUpRight aria-hidden />
        </TextButton>
      }
    >
      {updates.length === 0 ? (
        <p className="px-5 py-8 text-center text-body-small text-text-secondary">
          {/* TODO(copy): no empty state is designed for this card. */}
          No updates yet.
        </p>
      ) : (
        <ul>
          {updates.map((update) => (
            <li
              key={update.id}
              className="flex flex-col gap-1 border-t border-border px-3.5 py-3 first:border-t-0 lg:flex-row lg:px-5"
            >
              <time
                dateTime={update.at}
                className="shrink-0 text-caption text-text-secondary lg:w-18 lg:pt-0.5"
              >
                {dates.shortDate(update.at)}
              </time>
              <div className="flex min-w-0 flex-col gap-1">
                <h3 className="text-body-small font-medium text-text-primary">
                  {update.title}
                </h3>
                <p className="text-caption text-text-secondary lg:text-body-small">
                  {update.body}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function MoreFromLinnium({ emailOnLaunch }: { emailOnLaunch: boolean }) {
  const { business } = useBusiness();
  const desktop = useDesktop();
  const queryClient = useQueryClient();
  const saveFailed = useSaveFailed();
  const labelId = useId();
  const save = useMutation({
    mutationFn: (next: boolean) => updateProductEmails(business.id, next),
    onSuccess: (result) =>
      queryClient.setQueryData<ProductsData>(
        keys.products(business.id),
        (old) => old && { ...old, ...result },
      ),
    onError: (_, next) =>
      saveFailed("your email choice", () => save.mutate(next)),
  });
  return (
    <section
      aria-labelledby="more-from-linnium"
      className="flex flex-col gap-3 rounded-lg border border-dashed border-border-strong bg-surface-card p-4 lg:w-145 lg:shrink-0 lg:p-6"
    >
      <div className="flex items-center gap-3 lg:flex-col lg:items-start">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-black lg:size-11">
          <Logo
            variant="holding-icon-on-dark"
            height={desktop ? 22 : 18}
            alt=""
          />
        </span>
        <div className="flex flex-col gap-0.5 lg:gap-3">
          <p className="text-label text-text-secondary">More from Linnium</p>
          <h2
            id="more-from-linnium"
            className="text-card-title text-text-primary lg:text-section-title"
          >
            More products are on the way
          </h2>
        </div>
      </div>
      <p className="text-body-small text-text-secondary">
        Each one uses this same sign-in, bill and team list, so adding one takes
        a click.
      </p>
      <div className="mt-auto flex items-center justify-between gap-3 rounded-md bg-surface-subtle px-3 py-2.5 lg:px-3.5">
        <span id={labelId} className="text-body-small text-text-primary">
          {desktop
            ? "Email me when a new product launches"
            : "Email me when one launches"}
        </span>
        <Switch
          aria-labelledby={labelId}
          checked={save.isPending ? save.variables : emailOnLaunch}
          onCheckedChange={(next) => save.mutate(next)}
        />
      </div>
      <TextButton asChild className="self-start">
        <ExternalLink href={links.feedback}>
          Tell us what to build next
          <ArrowUpRight aria-hidden />
        </ExternalLink>
      </TextButton>
    </section>
  );
}
