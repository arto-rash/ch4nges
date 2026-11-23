import type { Metadata } from "next";
import { Suspense } from "react";
import { Dossier } from "@/components/well/dossier";

export const metadata: Metadata = { title: "Well" };

export default function WellPage() {
  return (
    <Suspense fallback={null}>
      <Dossier />
    </Suspense>
  );
}
