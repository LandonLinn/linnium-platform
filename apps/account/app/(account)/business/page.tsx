import type { Metadata } from "next";
import { BusinessPage } from "./business";

export const metadata: Metadata = { title: "Business details" };

export default function Page() {
  return <BusinessPage />;
}
