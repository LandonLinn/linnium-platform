import type { ActivityEvent } from "@linnium/api-client/account";
import { Avatar, cn, Logo } from "@linnium/ui";

/** The person's initials, or the Linnium icon when no person did it. */
export function ActorMark({
  actor,
  size = "small",
}: {
  actor: ActivityEvent["actor"];
  size?: "small" | "medium";
}) {
  if (actor.email) return <Avatar name={actor.name} size={size} />;
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center bg-black",
        size === "small"
          ? "size-6 rounded-md max-lg:rounded-full"
          : "size-8 rounded-lg",
      )}
    >
      <Logo
        variant="holding-icon-on-dark"
        height={size === "small" ? 12 : 16}
        alt=""
      />
    </span>
  );
}

/** Key facts are darker and medium weight, the rest is secondary. */
export function ActivityText({ text }: { text: ActivityEvent["text"] }) {
  return text.map((part, index) =>
    part.strong ? (
      <strong key={index} className="font-medium text-text-primary">
        {part.text}
      </strong>
    ) : (
      <span key={index}>{part.text}</span>
    ),
  );
}

export const areaNames: Record<ActivityEvent["area"], string> = {
  billing: "Billing",
  team: "Team",
  security: "Security",
  business: "Business",
  products: "Products",
};

export const activityProductNames: Record<ActivityEvent["product"], string> = {
  account: "Linnium account",
  all: "All products",
  repyx: "Repyx",
};
