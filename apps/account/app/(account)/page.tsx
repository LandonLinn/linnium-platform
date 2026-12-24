import type { Metadata } from "next";
import { Overview } from "./overview";

export const metadata: Metadata = { title: "Overview" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string | string[] }>;
}) {
  return <Overview welcome={"welcome" in (await searchParams)} />;
}
