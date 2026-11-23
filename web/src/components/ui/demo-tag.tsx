import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";
import { Tip } from "./tip";

/** Shown wherever data is synthetic. Honest labelling is part of the design. */
export function DemoTag({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <Tip content={t("app.demoDataHint")}>
      <span
        tabIndex={0}
        className={cn(
          "inline-flex h-5 items-center gap-1 rounded border border-dashed border-line-strong px-1.5 text-[11px] font-medium whitespace-nowrap text-dim",
          className,
        )}
      >
        <FlaskConical className="size-3" aria-hidden />
        {!compact && t("app.demoData")}
        {compact && <span className="sr-only">{t("app.demoData")}</span>}
      </span>
    </Tip>
  );
}
