import { Gallery } from "@linnium/ui/gallery";
import { notFound } from "next/navigation";

export const metadata = { title: "Shared components" };

export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Gallery />;
}
