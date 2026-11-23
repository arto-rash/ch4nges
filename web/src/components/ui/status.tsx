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

export function StatusDot({ status, className }: { status: WellStatus; className?: string }) {
  return <span aria-hidden className={cn("inline-block size-2 shrink-0 rounded-full", className)} style={{ background: statusVar[status] }} />;
}

/** Colour is never the only signal: the dot always comes with its word. */
export function StatusBadge({ status, className }: { status: WellStatus; className?: string }) {
  const c = statusVar[status];
  return (
    <span
      className={cn("inline-flex h-6 items-center gap-1.5 rounded-md px-2 text-[12px] font-medium whitespace-nowrap", className)}
      style={{ background: `color-mix(in srgb, ${c} 14%, transparent)`, color: "var(--text)" }}
    >
      <StatusDot status={status} />
      {t(`status.${status}`)}
    </span>
  );
}

const screeningTone: Record<Screening, string> = { non_detect: "var(--ok)", detect: "var(--warning)", detect_high: "var(--danger)" };

export function ScreeningBadge({ value, className }: { value: Screening | null; className?: string }) {
  if (!value) return <span className="text-faint">–</span>;
  const c = screeningTone[value];
  return (
    <span className={cn("inline-flex h-6 items-center gap-1.5 rounded-md border px-2 text-[12px] font-medium whitespace-nowrap", className)} style={{ borderColor: `color-mix(in srgb, ${c} 45%, transparent)` }}>
      <span aria-hidden className="size-1.5 rounded-full" style={{ background: c }} />
      {t(`screening.${value}`)}
    </span>
  );
}

const severityTone: Record<Severity, string> = { critical: "var(--danger)", warning: "var(--warning)", info: "var(--info)" };

export function SeverityBadge({ value }: { value: Severity }) {
  const c = severityTone[value];
  return (
    <span className="inline-flex h-5 items-center gap-1 rounded px-1.5 text-[11px] font-semibold tracking-wide uppercase" style={{ color: c, background: `color-mix(in srgb, ${c} 12%, transparent)` }}>
      {t(`severity.${value}`)}
    </span>
  );
}

export const severityColor = (s: Severity) => severityTone[s];
