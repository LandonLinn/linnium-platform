import type { Metadata } from "next";
import { Locations } from "./locations";

export const metadata: Metadata = { title: "Locations" };

export default function Page() {
  return <Locations />;
}
