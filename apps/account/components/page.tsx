"use client";

import { History, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { ExternalLink } from "@/components/external";
import { links } from "@/lib/links";
import { useDesktop } from "@/lib/use-desktop";

/** Page title, sections and footer with the spacing every page shares. */
export function Page({
  title,
  description,
  actions,
  note,
  noteIcon: NoteIcon = History,
  showStatus = false,
  back,
  children,
}: {
  title: ReactNode;
  description: ReactNode;
  actions?: ReactNode;
  /** One line about where changes are logged. */
  note?: ReactNode;
  noteIcon?: LucideIcon;
  showStatus?: boolean;
  /** Link above the title, on a page inside another page. */
  back?: ReactNode;
  children: ReactNode;
}) {
  const desktop = useDesktop();
  const linkClass =
    "relative rounded-xs hover:underline max-lg:before:absolute max-lg:before:-inset-x-2 max-lg:before:-inset-y-3";
  const status = links.systemStatus && (
    <ExternalLink href={links.systemStatus} className={linkClass}>
      Status
    </ExternalLink>
  );
  const footerLinks = (
    <>
      <ExternalLink href={links.privacy} className={linkClass}>
        Privacy
      </ExternalLink>
      <ExternalLink href={links.terms} className={linkClass}>
        Terms
      </ExternalLink>
      {(showStatus || !desktop) && status}
      <ExternalLink href={links.support} className={linkClass}>
        {desktop ? "Contact support" : "Support"}
      </ExternalLink>
    </>
  );
  const copyright = `© ${new Date().getFullYear()} Linnium LLC`;

  return (
    <div className="flex flex-col gap-4 px-4 pt-5 pb-6 lg:gap-5 lg:px-8 lg:pt-7 lg:pb-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {back && <div className="flex pb-3">{back}</div>}
          <h1 className="text-page-title text-text-primary">{title}</h1>
          <p className="text-text-secondary max-lg:text-body-small lg:text-body">
            {description}
          </p>
        </div>
        {actions && (
          <div className="flex shrink-0 gap-2.5 max-lg:*:flex-1">{actions}</div>
        )}
      </div>
      {children}
      {desktop ? (
        <footer className="flex items-center gap-4 pt-2 text-caption text-text-secondary">
          <p className="flex min-w-0 flex-1 items-center gap-1.5">
            {note ? (
              <>
                <NoteIcon aria-hidden className="size-4 shrink-0" />
                {note}
              </>
            ) : (
              copyright
            )}
          </p>
          {footerLinks}
        </footer>
      ) : (
        <footer className="flex flex-col gap-4 text-caption text-text-secondary">
          {note && (
            <p className="flex items-start gap-2">
              <NoteIcon aria-hidden className="size-5 shrink-0" />
              {note}
            </p>
          )}
          <div className="flex flex-col gap-2">
            <div className="flex gap-4">{footerLinks}</div>
            <p>{copyright}</p>
          </div>
        </footer>
      )}
    </div>
  );
}
