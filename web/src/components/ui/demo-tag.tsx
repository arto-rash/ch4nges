import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";

/** Marks simulated Sentinel data. Plain text, said once where it applies. */
export function SimTag({ className }: { className?: string }) {
  return <span className={cn("text-[13px] font-medium text-faint", className)} title={t("app.simHint")}>{t("app.simulated")}</span>;
}
