import { FileText, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";

function StateLayout({
  className,
  tile,
  title,
  body,
  actions,
  footer,
  ...props
}: Omit<ComponentProps<"div">, "title"> & {
  tile: ReactNode;
  title: ReactNode;
  body: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div
      className={cn("flex flex-col items-center gap-3 px-6 py-10", className)}
      {...props}
    >
      {tile}
      <div className="flex max-w-105 flex-col gap-1 text-center">
        <p className="text-card-title text-text-primary">{title}</p>
        <p className="text-body-small text-text-secondary">{body}</p>
      </div>
      {actions && (
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          {actions}
        </div>
      )}
      {footer}
    </div>
  );
}

/** Say what will appear and when, plus the one action that fills it. */
export function EmptyState({
  className,
  icon: Icon = FileText,
  title,
  children,
  actions,
}: {
  className?: string;
  icon?: LucideIcon;
  title: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <StateLayout
      className={className}
      tile={
        <span className="flex size-11 items-center justify-center text-text-secondary">
          <Icon aria-hidden className="size-5" />
        </span>
      }
      title={title}
      body={children}
      actions={actions}
    />
  );
}

/** Say whose fault it is, that the account is safe, and what to do. */
export function ErrorState({
  className,
  icon: Icon = TriangleAlert,
  title = "We couldn’t load this",
  children = "This is on our side. Nothing about your account changed. Try again in a moment.",
  actions,
  requestId,
}: {
  className?: string;
  icon?: LucideIcon;
  title?: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  requestId?: string;
}) {
  return (
    <StateLayout
      role="alert"
      className={className}
      tile={
        <span className="flex size-11 items-center justify-center rounded-full bg-error-bg text-error">
          <Icon aria-hidden className="size-5" />
        </span>
      }
      title={title}
      body={children}
      actions={actions}
      footer={
        requestId && (
          <p className="text-caption text-text-tertiary">
            Reference: {requestId} &nbsp;·&nbsp; share this with support
          </p>
        )
      }
    />
  );
}

/** One gray bar. Give it a width and height that match the real content. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative block h-2.5 w-40 animate-late overflow-hidden rounded-xs bg-border after:absolute after:inset-y-0 after:left-0 after:w-1/3 after:animate-shimmer after:bg-surface-subtle motion-reduce:after:hidden",
        className,
      )}
    />
  );
}

/** Wraps skeletons and tells screen readers that something is loading. */
export function Loading({
  className,
  label,
  children,
}: {
  className?: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
