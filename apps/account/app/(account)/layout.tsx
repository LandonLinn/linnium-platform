import type { ReactNode } from "react";
import { Analytics } from "@/components/analytics";
import { Shell } from "@/components/shell/shell";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <Shell>{children}</Shell>
      <Analytics />
    </>
  );
}
