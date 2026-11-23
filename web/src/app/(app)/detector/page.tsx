import type { Metadata } from "next";
import { Detector } from "@/components/detector/detector";

export const metadata: Metadata = { title: "Detector" };

export default function DetectorPage() {
  return <Detector />;
}
