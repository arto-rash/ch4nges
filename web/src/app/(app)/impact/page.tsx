import type { Metadata } from "next";
import { Impact } from "@/components/impact/impact";

export const metadata: Metadata = { title: "Impact" };

export default function ImpactPage() {
  return <Impact />;
}
