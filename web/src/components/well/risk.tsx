import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";
import type { RiskFactor } from "@/lib/types";

// Amber is the one accent; red is kept for gas alarms.
const band = (s: number) => (s >= 45 ? "var(--amber)" : "var(--text-dim)");

export function RiskMeter({ score, className }: { score: number; className?: string }) {
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between">
        <span className="text-[12.5px] text-dim">{t("explore.risk")}</span>
        <span className="tnum text-[13px] font-medium">
          {score}
          <span className="text-faint"> / 100</span>
        </span>
      </div>
      <div className="relative mt-2.5 h-px bg-line-strong" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score} aria-label={t("explore.risk")}>
        <div className="absolute top-[-1px] left-0 h-[3px]" style={{ width: `${score}%`, background: band(score) }} />
      </div>
    </div>
  );
}

export function RiskBreakdown({ score, factors }: { score: number; factors: RiskFactor[] }) {
  return (
    <div>
      <div className="flex items-end gap-3">
        <div className="numeral text-[88px]">{score}</div>
        <div className="pb-2 text-[10.5px] tracking-[0.2em] text-dim uppercase">
          <span className="block font-display text-[20px] font-extralight tracking-normal text-faint normal-case">/100</span>
          {t("explore.risk")}
        </div>
      </div>
      <div className="relative mt-5 h-px bg-line-strong">
        <div className="absolute top-[-1px] left-0 h-[3px]" style={{ width: `${score}%`, background: band(score) }} />
      </div>
      <ul className="mt-6 flex flex-col">
        {factors.map((f) => {
          const max = f.key === "building" ? 30 : f.key === "water" ? 20 : 25;
          // per-factor bars are relative to that factor's maximum points
          return (
            <li key={f.key} className="border-b border-line py-3.5 last:border-0">
              <div className="flex items-baseline justify-between gap-3 text-[14px]">
                <span>{f.label}</span>
                <span className="tnum text-dim">
                  {f.value} · <span className={cn("font-medium", f.points > 0 ? "text-text" : "text-faint")}>{t("well.points", { n: f.points })}</span>
                </span>
              </div>
              <div className="relative mt-2.5 h-px bg-line">
                <div className="absolute top-0 left-0 h-px bg-text/80" style={{ width: `${(f.points / max) * 100}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
