import type { Metadata } from "next";
import { Suspense } from "react";
import { FieldApp } from "@/components/field/field";

export const metadata: Metadata = { title: "Field" };

export default function FieldPage() {
  return (
    <Suspense fallback={null}>
      <FieldApp />
    </Suspense>
  );
}
