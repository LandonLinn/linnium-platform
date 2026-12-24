import { Logo, TextButton } from "@linnium/ui";
import type { ReactNode } from "react";
import { ExternalLink } from "@/components/external";
import { links } from "@/lib/links";

/** Light page with the logo, help and legal links (Figma 53:5987). */
export function InviteLayout({ children }: { children: ReactNode }) {
  const linkClass =
    "relative rounded-xs before:absolute before:-inset-x-2 before:-inset-y-3.5 hover:underline";
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-20 shrink-0 items-center justify-between px-4 lg:px-10">
        <Logo variant="linnium-on-light" height={28.8} />
        <p className="flex items-center gap-3 text-body-small text-text-secondary">
          <span className="max-md:hidden">Need help?</span>
          <TextButton asChild>
            <ExternalLink href={links.support}>Contact support</ExternalLink>
          </TextButton>
        </p>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-2">
        {children}
      </main>
      <footer className="flex h-16 shrink-0 items-center justify-center gap-5 text-caption text-text-secondary">
        <p>© {new Date().getFullYear()} Linnium LLC</p>
        <ExternalLink href={links.terms} className={linkClass}>
          Terms
        </ExternalLink>
        <ExternalLink href={links.privacy} className={linkClass}>
          Privacy
        </ExternalLink>
        {links.systemStatus && (
          <ExternalLink href={links.systemStatus} className={linkClass}>
            Status
          </ExternalLink>
        )}
      </footer>
    </div>
  );
}

export function InviteCard({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full max-w-110 flex-col gap-4.5 rounded-xl border border-border bg-surface-card p-5 shadow-popover md:p-8">
      {children}
    </div>
  );
}

export function InviteTitle({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <h1
        id="invite-title"
        tabIndex={-1}
        className="text-section-title text-text-primary outline-none"
      >
        {title}
      </h1>
      <p className="text-body-small text-text-secondary">{children}</p>
    </div>
  );
}
