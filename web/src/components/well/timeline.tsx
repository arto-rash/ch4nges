import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";
import { PIPELINE, type WellStatus } from "@/lib/types";

/** candidate → confirmed → monitored → plugged → verified. Registry and dismissed wells sit outside the path. */
export function Timeline({ status }: { status: WellStatus }) {
  const at = PIPELINE.indexOf(status === "registered" ? "candidate" : status);
  const off = status === "dismissed" || status === "registered";
  return (
    <ol className="grid grid-cols-5 gap-1.5" aria-label={t("well.timeline")}>
      {PIPELINE.map((s, i) => {
        const done = !off && i < at;
        const now = !off && i === at;
        return (
          <li key={s} aria-current={now ? "step" : undefined}>
            <div className="h-1 rounded-full" style={{ background: done || now ? `var(--st-${s})` : "var(--line)" }} />
            <div className={cn("mt-2 flex items-center gap-1 text-[13px]", now ? "font-semibold text-text" : done ? "text-dim" : "text-faint")}>
              {done && <Check className="size-3.5" aria-hidden />}
              {t(`status.${s}`)}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
