"use client";

import { SearchIcon, TriangleAlert } from "lucide-react";
import {
  createContext,
  useContext,
  useId,
  type ComponentProps,
  type ReactNode,
} from "react";
import { cn } from "./cn";

type FieldContext = {
  id: string;
  describedBy?: string;
  invalid: boolean;
};

const Context = createContext<FieldContext | null>(null);

/** Wires a control inside <Field> to its label, helper text and error. */
export function useFieldProps(props: {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: ComponentProps<"input">["aria-invalid"];
}) {
  const field = useContext(Context);
  return {
    id: props.id ?? field?.id,
    "aria-describedby": props["aria-describedby"] ?? field?.describedBy,
    "aria-invalid": props["aria-invalid"] ?? (field?.invalid || undefined),
  };
}

/** Label above, helper or error below. The label always stays visible. */
export function Field({
  className,
  label,
  helper,
  error,
  children,
}: {
  className?: string;
  label: ReactNode;
  helper?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <Context
      value={{
        id,
        describedBy: error || helper ? messageId : undefined,
        invalid: !!error,
      }}
    >
      <div className={cn("flex flex-col gap-1.5", className)}>
        <label
          htmlFor={id}
          className="self-start text-body-small font-medium text-text-primary"
        >
          {label}
        </label>
        {children}
        {/* Always in the page, so screen readers hear an error when it appears. */}
        <div id={messageId} aria-live="polite" className="empty:hidden">
          {error ? (
            <p className="flex items-center gap-1.5 text-caption font-medium text-error">
              <TriangleAlert aria-hidden className="size-3.5 shrink-0" />
              {error}
            </p>
          ) : helper ? (
            <p className="text-caption text-text-secondary">{helper}</p>
          ) : null}
        </div>
      </div>
    </Context>
  );
}

export const fieldClass =
  "w-full rounded-md border border-field bg-surface-card text-field text-text-primary hover:border-text-secondary field-focus placeholder:text-text-tertiary placeholder:opacity-100 disabled:cursor-not-allowed disabled:border-field disabled:bg-surface-subtle disabled:text-text-tertiary aria-invalid:border-error max-lg:min-h-11";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      {...props}
      {...useFieldProps(props)}
      className={cn(fieldClass, "px-3 py-field-y", className)}
    />
  );
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      {...props}
      {...useFieldProps(props)}
      className={cn(fieldClass, "min-h-20 px-3 py-field-y", className)}
    />
  );
}

/** Search box. `label` names it for screen readers. */
export function Search({
  className,
  label,
  placeholder = label,
  ...props
}: Omit<ComponentProps<"input">, "type"> & { label: string }) {
  return (
    <div className={cn("relative w-60", className)}>
      <SearchIcon
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-2.5 size-5 -translate-y-1/2 text-text-secondary"
      />
      <input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        className={cn(
          fieldClass,
          "h-9.5 pr-2.5 pl-9.5 text-body-small max-lg:h-11",
        )}
        {...props}
      />
    </div>
  );
}
