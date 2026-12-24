"use client";

import { ApiError } from "@linnium/api-client/client";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  cn,
  ErrorState,
  Loading,
  Skeleton,
  TextButton,
} from "@linnium/ui";
import type { UseQueryResult } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useId, type ReactNode } from "react";
import { useDesktop } from "@/lib/use-desktop";
import { ExternalLink } from "@/components/external";
import { links } from "@/lib/links";

/**
 * A titled card. On desktop the title sits inside the card. On mobile it is a
 * heading above it, and the action is shortened when a mobile one is given.
 */
export function Section({
  id,
  className,
  title,
  mobileTitle = title,
  count,
  subtitle,
  mobileSubtitle = subtitle,
  badge,
  action,
  mobileAction = action,
  header,
  footer,
  plainFooter = false,
  bare = false,
  children,
}: {
  id?: string;
  className?: string;
  title: ReactNode;
  mobileTitle?: ReactNode;
  count?: number;
  subtitle?: ReactNode;
  mobileSubtitle?: ReactNode;
  badge?: ReactNode;
  action?: ReactNode;
  mobileAction?: ReactNode;
  /** Replaces the desktop card header, for cards with search or filters. */
  header?: (titleId: string) => ReactNode;
  footer?: ReactNode;
  /** White instead of gray, for the last line of a table. */
  plainFooter?: boolean;
  /** On mobile the children bring their own cards. */
  bare?: boolean;
  children: ReactNode;
}) {
  const desktop = useDesktop();
  const titleId = useId();
  const body = (
    <>
      <div className="flex flex-1 flex-col">{children}</div>
      {footer && (
        <div
          className={cn(
            "border-t border-border px-3.5 py-2.5 text-caption text-text-secondary lg:px-5",
            plainFooter ? "lg:py-3.5" : "bg-surface-subtle",
          )}
        >
          {footer}
        </div>
      )}
    </>
  );

  if (desktop) {
    return (
      <Card
        id={id}
        aria-labelledby={titleId}
        className={cn("flex scroll-mt-20 flex-col", className)}
      >
        {header ? (
          header(titleId)
        ) : (
          <CardHeader
            title={title}
            titleId={titleId}
            count={count}
            subtitle={subtitle}
            action={action ?? badge}
          />
        )}
        {body}
      </Card>
    );
  }
  return (
    <section
      id={id}
      aria-labelledby={titleId}
      className="flex scroll-mt-20 flex-col gap-3.5"
    >
      <div>
        <div className="flex items-center gap-2.5">
          <h2 id={titleId} className="text-section-title text-text-primary">
            {mobileTitle}
          </h2>
          {count !== undefined && <Badge>{count}</Badge>}
          {badge}
          {mobileAction && <div className="ml-auto">{mobileAction}</div>}
        </div>
        {mobileSubtitle && (
          <p className="text-caption text-text-secondary">{mobileSubtitle}</p>
        )}
      </div>
      {bare ? (
        children
      ) : (
        <Card className={cn("flex flex-col", className)}>{body}</Card>
      )}
    </section>
  );
}

/** "View all >" */
export function SectionLink({
  href,
  chevron = true,
  children,
}: {
  href: string;
  chevron?: boolean;
  children: ReactNode;
}) {
  return (
    <TextButton asChild>
      <Link href={href}>
        {children}
        {chevron && <ChevronRight aria-hidden />}
      </Link>
    </TextButton>
  );
}

export type Fact = {
  label: ReactNode;
  value: ReactNode;
  caption?: ReactNode;
  badge?: ReactNode;
  /** Text such as a card number is smaller than an amount. */
  small?: boolean;
  /** Money that is past due. */
  tone?: "error";
};

const valueSize = {
  large: "text-number lg:text-number-large",
  medium: "text-card-title lg:text-number",
  small: "text-body font-medium",
};

/** Four facts in a row on desktop, two by two on mobile. */
export function Facts({
  className,
  size = "large",
  divided = true,
  facts,
}: {
  className?: string;
  size?: keyof typeof valueSize;
  divided?: boolean;
  facts: Fact[];
}) {
  return (
    <dl
      className={cn(
        "grid grid-cols-2 gap-px bg-border lg:grid-cols-4",
        !divided && "lg:gap-0",
        className,
      )}
    >
      {facts.map((fact, index) => (
        <div
          key={index}
          className={cn(
            "flex min-w-0 flex-col gap-1 bg-surface-card px-3.5 py-3 lg:px-5",
            size === "large" && "lg:gap-1.5 lg:py-4",
          )}
        >
          <dt className="text-label text-text-secondary">{fact.label}</dt>
          <dd
            className={cn(
              "text-text-primary",
              valueSize[size],
              fact.small && "text-card-title lg:text-number",
              fact.tone === "error" && "text-error",
            )}
          >
            {fact.value}
          </dd>
          {(fact.caption || fact.badge) && (
            <dd className="flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-text-secondary lg:text-body-small">
              {fact.caption && <span>{fact.caption}</span>}
              {fact.badge}
            </dd>
          )}
        </div>
      ))}
    </dl>
  );
}

export function FactsSkeleton({
  className,
  labels,
}: {
  className?: string;
  labels: string[];
}) {
  return (
    <Facts
      className={className}
      facts={labels.map((label) => ({
        label,
        value: <Skeleton className="my-1 h-4.5 w-24" />,
        caption: <Skeleton className="w-15" />,
      }))}
    />
  );
}

/** Rows of gray bars for lists and tables. */
export function RowsSkeleton({
  rows = 4,
  avatar = false,
}: {
  rows?: number;
  avatar?: boolean;
}) {
  return Array.from({ length: rows }, (_, index) => (
    <div
      key={index}
      className="flex items-center gap-3 border-t border-border px-3.5 py-3.5 first:border-t-0 lg:px-5"
    >
      {avatar && <Skeleton className="size-8 rounded-full" />}
      <Skeleton className="w-1/4" />
      <Skeleton className="w-1/3" />
      <Skeleton className="ml-auto w-15" />
    </div>
  ));
}

/** The loading, error and loaded states every data section has. */
export function Async<T>({
  query,
  label,
  loading,
  errorTitle,
  errorBody,
  children,
}: {
  query: Pick<
    UseQueryResult<T>,
    "data" | "error" | "isPending" | "isFetching" | "refetch"
  >;
  /** What is loading, for screen readers: "invoices". */
  label: string;
  loading: ReactNode;
  errorTitle?: ReactNode;
  errorBody?: ReactNode;
  children: (data: T) => ReactNode;
}) {
  const { data, error, isFetching, refetch } = query;
  if (data !== undefined) return children(data);
  if (!error) return <Loading label={`Loading ${label}`}>{loading}</Loading>;
  return (
    <ErrorState
      title={errorTitle}
      requestId={error instanceof ApiError ? error.requestId : undefined}
      actions={
        <>
          <Button
            size="small"
            variant="secondary"
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            Try again
          </Button>
          {links.systemStatus && (
            <Button asChild size="small" variant="ghost">
              <ExternalLink href={links.systemStatus}>
                System status
              </ExternalLink>
            </Button>
          )}
        </>
      }
    >
      {errorBody}
    </ErrorState>
  );
}
