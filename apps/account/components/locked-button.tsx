import { Button, Tooltip, type ButtonProps } from "@linnium/ui";
import { LockKeyhole } from "lucide-react";
import type { MouseEvent } from "react";

/**
 * A button this role cannot use. It stays in the tab order, so everyone can
 * reach the tooltip that says who can.
 */
export function LockedButton({
  reason,
  ...props
}: Omit<ButtonProps, "onClick" | "disabled" | "asChild"> & { reason: string }) {
  return (
    <Tooltip
      text={
        <span className="flex items-center gap-2">
          <LockKeyhole aria-hidden className="size-4 shrink-0" />
          {reason}
        </span>
      }
    >
      <Button
        aria-disabled
        onClick={(event: MouseEvent) => event.preventDefault()}
        {...props}
        // Lets the pointer reach it for the tooltip.
        style={{ pointerEvents: "auto", cursor: "not-allowed" }}
      />
    </Tooltip>
  );
}
