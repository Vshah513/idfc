import type { Metadata } from "next";
import { Lost } from "@/components/pages/Lost";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return <Lost />;
}
