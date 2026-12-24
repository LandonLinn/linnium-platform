import { CircleCheck, History, TriangleAlert } from "lucide-react";

export type StatusTone = "success" | "warning" | "error" | "info";

export const toneText = {
  success: "text-success",
  warning: "text-warning",
  error: "text-error",
  info: "text-info",
} satisfies Record<StatusTone, string>;

export const toneBg = {
  success: "bg-success-bg",
  warning: "bg-warning-bg",
  error: "bg-error-bg",
  info: "bg-info-bg",
} satisfies Record<StatusTone, string>;

export const toneIcon = {
  success: CircleCheck,
  warning: TriangleAlert,
  error: TriangleAlert,
  info: History,
} satisfies Record<StatusTone, unknown>;
