import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";
import type { RiskFactor } from "@/lib/types";

const band = (s: number) => (s >= 70 ? "var(--danger)" : s >= 45 ? "var(--warning)" : "var(--text-dim)");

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
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score} aria-label={t("explore.risk")}>
        <div className="h-full rounded-full" style={{ width: `${score}%`, background: band(score) }} />
      </div>
    </div>
  );
}

export function RiskBreakdown({ score, factors }: { score: number; factors: RiskFactor[] }) {
  return (
    <div>
      <div className="flex items-end justify-between">
        <div className="tnum text-[40px] leading-none font-medium tracking-tight" style={{ color: band(score) }}>
          {score}
        </div>
        <div className="text-[12px] text-faint">/ 100</div>
      </div>
      <ul className="mt-4 flex flex-col gap-3">
        {factors.map((f) => {
          const max = f.key === "building" ? 30 : f.key === "water" ? 20 : 25;
          // per-factor bars are relative to that factor's maximum points
          return (
            <li key={f.key}>
              <div className="flex items-baseline justify-between gap-3 text-[13px]">
                <span>{f.label}</span>
                <span className="tnum text-dim">
                  {f.value} · <span className={cn("font-medium", f.points > 0 ? "text-text" : "text-faint")}>{t("well.points", { n: f.points })}</span>
                </span>
              </div>
              <div className="mt-1.5 flex h-1 gap-px overflow-hidden rounded-full bg-line">
                <div className="h-full bg-text/70" style={{ width: `${(f.points / max) * 100}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
