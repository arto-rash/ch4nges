import type { Metadata } from "next";
import { Suspense } from "react";
import { Monitoring } from "@/components/monitoring/monitoring";

export const metadata: Metadata = { title: "Monitoring" };

export default function MonitoringPage() {
  return (
    <Suspense fallback={null}>
      <Monitoring />
    </Suspense>
  );
}
