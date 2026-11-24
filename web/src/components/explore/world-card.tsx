"use client";

import { X } from "lucide-react";
import type { InfraPick } from "@/components/map/world-infra";
import { INFRA_HEX } from "@/components/map/world-infra";
import type { WorldWell } from "@/components/map/world-wells";
import { WORLD_HEX } from "@/components/map/world-wells";
import { useTheme } from "@/lib/theme";
import { num } from "@/lib/format";
import { t } from "@/lib/i18n";

const title = (s: string | null) => (s ? s.toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase()) : null);

/** A registered well from the worldwide layer: what the source registry says, nothing more. */
export function WorldCard({ well, onClose }: { well: WorldWell; onClose: () => void }) {
  const [theme] = useTheme();
  const rows: [string, string | null][] = [
    [t("world.operator"), title(well.operator)],
    [t("world.place"), [title(well.state), title(well.country)].filter(Boolean).join(", ") || null],
    [t("world.spud"), well.spud ? String(well.spud) : null],
    [t("world.setting"), well.offshore ? t("world.offshore") : t("world.onshore")],
    [t("world.coords"), `${well.lat.toFixed(5)}, ${well.lng.toFixed(5)}`],
  ];
  return (
    <aside className="absolute right-3 bottom-3 z-20 w-[min(360px,calc(100%-24px))] border border-line-strong bg-panel shadow-2xl shadow-black/30 lg:top-3 lg:bottom-auto">
      <header className="flex items-start justify-between gap-3 border-b border-line px-5 pt-4 pb-4">
        <div className="min-w-0">
          <div className="eyebrow">{t("world.kicker")}</div>
          <h2 className="mt-2 truncate font-display text-[24px]">{title(well.name) ?? t("world.unnamed")}</h2>
          <div className="mt-2 flex items-center gap-2 text-[13px]">
            <span className="size-2.5" style={{ background: WORLD_HEX[theme][well.status] }} aria-hidden />
            <span>{t(`world.status.${well.status}`)}</span>
            {well.orphan && <span className="ml-1 border border-line-strong px-1.5 py-px text-[10.5px] tracking-[0.16em] uppercase">{t("world.orphan")}</span>}
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label={t("common.close")} className="grid size-9 shrink-0 place-items-center text-dim hover:text-text">
          <X className="size-4" />
        </button>
      </header>
      <dl className="px-5 py-2">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-4 border-b border-line py-2.5 text-[14px] last:border-0">
            <dt className="shrink-0 text-dim">{k}</dt>
            <dd className="tnum min-w-0 truncate text-right">{v ?? "–"}</dd>
          </div>
        ))}
      </dl>
      <p className="border-t border-line px-5 py-3 text-[12px] text-faint">{t(`world.sourceBy.${well.source}`)}</p>
    </aside>
  );
}

/** A field outline, offshore platform or gas flare from the worldwide context layers. */
export function InfraCard({ pick, onClose }: { pick: InfraPick; onClose: () => void }) {
  const [theme] = useTheme();
  const hex = INFRA_HEX[theme];
  const kind = t(`world.kind.${pick.kind}`);
  const name = pick.kind === "flare" ? t("world.kind.flare") : (title(pick.name) ?? t("world.unnamedField"));
  const rows: [string, string | null][] =
    pick.kind === "field"
      ? [[t("world.place"), title(pick.country)], [t("world.setting"), pick.offshore ? t("world.offshore") : t("world.onshore")], [t("world.area"), pick.area ? `${num(pick.area)} km²` : null]]
      : pick.kind === "platform"
        ? [[t("world.operator"), title(pick.operator)], [t("world.place"), title(pick.country)], [t("world.installed"), pick.year ? String(pick.year) : null], [t("world.state"), title(pick.status)]]
        : [[t("world.place"), title(pick.country)], [t("world.flared"), pick.volume !== null ? `${num(pick.volume, 1)} ${t("world.mmcf")}` : null]];
  return (
    <aside className="absolute right-3 bottom-3 z-20 w-[min(360px,calc(100%-24px))] border border-line-strong bg-panel shadow-2xl shadow-black/30 lg:top-3 lg:bottom-auto">
      <header className="flex items-start justify-between gap-3 border-b border-line px-5 pt-4 pb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="size-2.5" style={{ background: hex[pick.kind] }} aria-hidden />
            <span className="eyebrow">{kind}</span>
          </div>
          <h2 className="mt-2 truncate font-display text-[24px]">{name}</h2>
        </div>
        <button type="button" onClick={onClose} aria-label={t("common.close")} className="grid size-9 shrink-0 place-items-center text-dim hover:text-text">
          <X className="size-4" />
        </button>
      </header>
      <dl className="px-5 py-2">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-4 border-b border-line py-2.5 text-[14px] last:border-0">
            <dt className="shrink-0 text-dim">{k}</dt>
            <dd className="tnum min-w-0 truncate text-right">{v ?? "–"}</dd>
          </div>
        ))}
      </dl>
      <p className="border-t border-line px-5 py-3 text-[12px] text-faint">{pick.kind === "flare" ? t("world.flareSource") : t("world.source")}</p>
    </aside>
  );
}
