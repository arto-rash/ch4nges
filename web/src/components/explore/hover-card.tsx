import { StatusBadge } from "@/components/ui/status";
import { t } from "@/lib/i18n";
import type { Hover } from "@/components/map/wells-layer";

export function HoverCard({ hover }: { hover: Hover }) {
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-20 hidden -translate-x-1/2 rounded-lg border border-line-strong bg-panel px-3 py-2 shadow-lg shadow-black/15 lg:block"
      style={{ left: hover.x, top: hover.y - 14, transform: "translate(-50%, -100%)" }}
    >
      <div className="flex items-center gap-2.5">
        <span className="tnum font-mono text-[12.5px] font-medium">{hover.code}</span>
        <StatusBadge status={hover.status} />
      </div>
      {hover.risk !== null && (
        <div className="mt-1 text-[12px] text-dim">
          {t("explore.risk")} <span className="tnum font-medium text-text">{hover.risk}</span>
          <span className="text-faint"> / 100</span>
          {hover.demo && <span className="ml-2 text-faint">· {t("app.demoData")}</span>}
        </div>
      )}
    </div>
  );
}
