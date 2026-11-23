import type { Metadata } from "next";
import { Suspense } from "react";
import { Explore } from "@/components/explore/explore";

export const metadata: Metadata = { title: "Explore" };

export default function MapPage() {
  return (
    <Suspense fallback={<div className="h-full bg-bg-sunken" />}>
      <Explore />
    </Suspense>
  );
}
