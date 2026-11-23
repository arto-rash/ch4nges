import { Activity, ClipboardCheck, Home, Leaf, Map, ScanSearch } from "lucide-react";
import type { MessageKey } from "@/lib/i18n";

export const NAV: { href: string; label: MessageKey; icon: typeof Map; tab?: boolean }[] = [
  { href: "/home", label: "nav.home", icon: Home, tab: true },
  { href: "/map", label: "nav.explore", icon: Map, tab: true },
  { href: "/detector", label: "nav.detector", icon: ScanSearch },
  { href: "/field", label: "nav.field", icon: ClipboardCheck, tab: true },
  { href: "/monitoring", label: "nav.monitoring", icon: Activity, tab: true },
  { href: "/impact", label: "nav.impact", icon: Leaf, tab: true },
];
