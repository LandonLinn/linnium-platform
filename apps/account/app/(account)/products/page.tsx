import type { Metadata } from "next";
import { Products } from "./products";

export const metadata: Metadata = { title: "Products" };

export default function Page() {
  return <Products />;
}
