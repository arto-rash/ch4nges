import { Activity, ClipboardCheck, Leaf, Map, ScanSearch } from "lucide-react";
import type { MessageKey } from "@/lib/i18n";

export const NAV: { href: string; label: MessageKey; icon: typeof Map }[] = [
  { href: "/map", label: "nav.explore", icon: Map },
  { href: "/detector", label: "nav.detector", icon: ScanSearch },
  { href: "/field", label: "nav.field", icon: ClipboardCheck },
  { href: "/monitoring", label: "nav.monitoring", icon: Activity },
  { href: "/impact", label: "nav.impact", icon: Leaf },
];
