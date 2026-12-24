import { siteUrl, urls } from "@linnium/config/urls";
import { ArrowLeft, ArrowRight, Check, TriangleAlert } from "lucide-react";
import Image from "next/image";
import type { ComponentProps, ReactNode } from "react";
import panel from "./assets/sign-in-panel.jpg";
import spark from "./assets/spark.svg";
import { cn } from "./cn";
import { Logo } from "./logo";

// The dark sign-in screens, carried over from the Linnium Site file. Both apps
// use them: customers in account, staff in internal (W-14).

const linkClass = "rounded-xs font-medium text-site-teal hover:underline";
const footerLink =
  "relative rounded-xs before:absolute before:-inset-x-2 before:-inset-y-3 hover:text-site-off-white";

/** Moves between the two sites. Each side is a link, so no state is shared. */
function Switcher({ current }: { current: "customer" | "employee" }) {
  const sides = [
    { id: "customer", label: "Customer", href: `${urls.account}/sign-in` },
    { id: "employee", label: "Employee", href: `${urls.internal}/sign-in` },
  ];
  return (
    <nav
      aria-label="Who is signing in"
      className="flex h-12 gap-1 rounded-full border border-site-border bg-site-surface p-1 text-site-label font-medium"
    >
      {sides.map((side) =>
        side.id === current ? (
          <span
            key={side.id}
            aria-current="page"
            className="flex flex-1 items-center justify-center rounded-full bg-site-off-white text-navy"
          >
            {side.label}
          </span>
        ) : (
          <a
            key={side.id}
            href={side.href}
            className="flex flex-1 items-center justify-center rounded-full text-site-muted hover:text-site-off-white"
          >
            {side.label}
          </a>
        ),
      )}
    </nav>
  );
}

export function SignInScreen({
  current,
  title,
  description,
  panel: { eyebrow, heading, points },
  children,
}: {
  current: "customer" | "employee";
  title: ReactNode;
  description: ReactNode;
  panel: { eyebrow: string; heading: ReactNode; points: string[] };
  children: ReactNode;
}) {
  return (
    <div className="relative isolate flex min-h-dvh gap-6 bg-site-black text-site-off-white on-dark lg:p-6">
      <Image
        src={panel}
        alt=""
        fill
        // 11 KB, so both copies share the original file.
        unoptimized
        loading="eager"
        className="-z-10 object-cover opacity-35 lg:hidden"
      />
      <div className="flex min-w-0 flex-1 flex-col items-center justify-between gap-10 px-7 pt-5 pb-6 lg:px-14 lg:pt-4 lg:pb-2">
        <header className="flex w-full items-center justify-between">
          <Logo variant="linnium-on-dark" className="h-7.25 w-auto lg:h-9" />
          <a
            href={urls.site}
            className="relative inline-flex items-center gap-2 rounded-xs text-body-small font-medium text-site-muted before:absolute before:-inset-x-2 before:-inset-y-3 hover:text-site-off-white lg:text-body"
          >
            <ArrowLeft aria-hidden className="size-3.5" />
            <span>
              <span className="max-lg:sr-only">Back to </span>
              linnium.com
            </span>
          </a>
        </header>
        <main className="flex w-full max-w-100 flex-col gap-4.5 lg:gap-5">
          <Switcher current={current} />
          <h1 className="pt-6.5 font-serif text-site-display-mobile text-white lg:pt-7 lg:text-site-display">
            {title}
          </h1>
          <p className="text-site-input font-light text-site-muted lg:text-site-lead">
            {description}
          </p>
          {children}
        </main>
        <footer className="flex w-full items-center gap-5 text-body-small text-site-muted">
          <p className="flex-1">© 2026 Linnium LLC</p>
          <a className={footerLink} href={siteUrl("/legal/privacy")}>
            Privacy
          </a>
          <a className={footerLink} href={siteUrl("/legal/terms")}>
            Terms
          </a>
          <a className={footerLink} href={urls.help}>
            Help
          </a>
        </footer>
      </div>
      <aside className="relative isolate hidden w-1/2 shrink-0 flex-col justify-end gap-5 overflow-hidden rounded-panel border border-site-border p-14 lg:flex xl:w-175">
        <Image
          src={panel}
          alt=""
          fill
          unoptimized
          loading="eager"
          className="-z-10 object-cover opacity-95"
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-linear-to-b from-site-black/0 to-site-black/85"
        />
        <p className="flex items-center gap-2 text-body-small font-medium text-site-teal">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={spark.src} alt="" width={12} height={12} />
          {eyebrow}
        </p>
        <h2 className="font-serif text-site-heading text-white">{heading}</h2>
        <ul className="flex flex-col gap-3.5 pt-3 text-site-lead leading-[1.3]">
          {points.map((point) => (
            <li key={point} className="flex items-center gap-3">
              <Check aria-hidden className="size-5 shrink-0 text-site-teal" />
              {point}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

/** The italic teal words in the serif headings. */
export function Accent({ children }: { children: ReactNode }) {
  return <em className="text-site-teal">{children}</em>;
}

export function SignInField({
  id,
  label,
  labelAction,
  inputAction,
  className,
  ...props
}: ComponentProps<"input"> & {
  id: string;
  label: string;
  /** A link on the right of the label. */
  labelAction?: ReactNode;
  /** A button inside the field, on the right. */
  inputAction?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-body font-medium">
        <label htmlFor={id}>{label}</label>
        {labelAction}
      </div>
      <div className="relative">
        <input
          id={id}
          className={cn(
            "h-13 w-full rounded-field border border-site-border bg-site-black px-4 text-site-input text-white field-focus placeholder:text-site-muted placeholder:opacity-100 aria-invalid:border-site-error [&::-ms-reveal]:hidden",
            inputAction && "pr-20",
            className,
          )}
          {...props}
        />
        {inputAction && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-2">
            {inputAction}
          </div>
        )}
      </div>
    </div>
  );
}

const pillClass =
  "flex h-14 w-full items-center justify-center rounded-full px-7 text-site-button transition-colors duration-100 disabled:pointer-events-none disabled:opacity-45";

export function SignInButton({
  className,
  type = "submit",
  ...props
}: ComponentProps<"button">) {
  return (
    <button
      type={type}
      className={cn(
        pillClass,
        "bg-site-teal text-navy hover:bg-site-teal-hover active:bg-site-teal-pressed",
        className,
      )}
      {...props}
    />
  );
}

/** An outlined pill that goes to another page. */
export function SignInLinkButton({ className, ...props }: ComponentProps<"a">) {
  return (
    <a
      className={cn(
        pillClass,
        "border-[1.5px] border-site-off-white text-site-off-white hover:bg-site-raised",
        className,
      )}
      {...props}
    />
  );
}

/** "New to Linnium? Create an account" */
export function SignInPrompt({
  question,
  action,
  href,
}: {
  question: string;
  action: string;
  href: string;
}) {
  return (
    <p className="flex flex-wrap justify-center gap-x-1.5 gap-y-1 pt-2 text-site-label text-site-muted">
      {question}
      <a
        href={href}
        className={cn(linkClass, "inline-flex items-center gap-1.5")}
      >
        {action}
        <ArrowRight aria-hidden className="size-4" />
      </a>
    </p>
  );
}

export function SignInTextLink({ className, ...props }: ComponentProps<"a">) {
  return <a className={cn(linkClass, "text-body", className)} {...props} />;
}

/** Announced when it appears. Keep it mounted and pass null when all is well. */
export function SignInError({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="empty:hidden">
      {children && (
        <p className="flex items-start gap-2 text-body font-medium text-site-error">
          <TriangleAlert aria-hidden className="mt-0.75 size-4 shrink-0" />
          {children}
        </p>
      )}
    </div>
  );
}
