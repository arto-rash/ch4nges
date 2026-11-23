import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";
import type { Screening, Severity, WellStatus } from "@/lib/types";

const statusVar: Record<WellStatus, string> = {
  candidate: "var(--st-candidate)",
  confirmed: "var(--st-confirmed)",
  monitored: "var(--st-monitored)",
  plugged: "var(--st-plugged)",
  verified: "var(--st-verified)",
  dismissed: "var(--st-dismissed)",
  registered: "var(--st-registered)",
};

export const statusColor = (s: WellStatus) => statusVar[s];

/** A small flat square in the status colour. No glow, no pill. */
export function StatusDot({ status, className }: { status: WellStatus; className?: string }) {
  return <span aria-hidden className={cn("inline-block size-2 shrink-0 rounded-[2px]", className)} style={{ background: statusVar[status] }} />;
}

/** Status as a word with its colour swatch. Colour is never the only signal. */
export function StatusBadge({ status, className }: { status: WellStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-[14px] font-semibold whitespace-nowrap", className)}>
      <StatusDot status={status} className="size-2.5" />
      {t(`status.${status}`)}
    </span>
  );
}

const screeningTone: Record<Screening, string> = { non_detect: "var(--ok)", detect: "var(--warning)", detect_high: "var(--danger)" };

export function ScreeningBadge({ value, className }: { value: Screening | null; className?: string }) {
  if (!value) return <span className="text-faint">–</span>;
  return (
    <span className={cn("inline-flex items-center gap-2 font-medium whitespace-nowrap", className)}>
      <span aria-hidden className="h-3 w-[3px] rounded-full" style={{ background: screeningTone[value] }} />
      {t(`screening.${value}`)}
    </span>
  );
}

const severityTone: Record<Severity, string> = { critical: "var(--danger)", warning: "var(--warning)", info: "var(--info)" };

export function SeverityBadge({ value }: { value: Severity }) {
  return (
    <span className="text-[12.5px] font-semibold" style={{ color: severityTone[value] }}>
      {t(`severity.${value}`)}
    </span>
  );
}

export const severityColor = (s: Severity) => severityTone[s];
