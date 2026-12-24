import type { ComponentProps } from "react";
import holdingOnDark from "./assets/logo-holding-icon-on-dark.svg";
import linniumOnDark from "./assets/logo-linnium-on-dark.svg";
import linniumOnLight from "./assets/logo-linnium-on-light.svg";

const logos = {
  "linnium-on-dark": linniumOnDark,
  "linnium-on-light": linniumOnLight,
  "holding-icon-on-dark": holdingOnDark,
};

/** Logo SVGs exported from Figma. Set the height, the width follows. */
export function Logo({
  variant,
  height = 36,
  alt = "Linnium",
  ...props
}: Omit<ComponentProps<"img">, "src" | "width" | "height"> & {
  variant: keyof typeof logos;
  height?: number;
}) {
  const logo = logos[variant];
  return (
    // An SVG gains nothing from next/image.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...props}
      src={logo.src}
      alt={alt}
      height={height}
      width={(logo.width / logo.height) * height}
    />
  );
}

/** Repyx keeps its own brand color, inside its product card only. */
export function RepyxMark({
  className,
  size = 40,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 40 40"
      width={size}
      height={size}
      className={className}
    >
      <rect width="40" height="40" rx="10" className="fill-repyx-blue" />
      <g className="fill-white">
        <rect x="9" y="23" width="6" height="8" rx="1.5" />
        <rect x="17" y="18" width="6" height="13" rx="1.5" />
        <rect x="25" y="10" width="6" height="21" rx="1.5" />
      </g>
    </svg>
  );
}
