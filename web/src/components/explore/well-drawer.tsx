"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Crosshair, X } from "lucide-react";
import type { Map as MlMap } from "maplibre-gl";
import Link from "next/link";
import { useEffect } from "react";
import { MapCrop } from "@/components/well/map-crop";
import { buttonClass } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/panel";
import { ScreeningBadge, StatusBadge } from "@/components/ui/status";
import { api } from "@/lib/api";
import { distance, leak } from "@/lib/format";
import { t } from "@/lib/i18n";
import type { WellDetail } from "@/lib/types";

/** Compact well card. Sized to its content; the map stays where you left it. */
export function WellDrawer({ code, onClose, map }: { code: string; onClose: () => void; map: MlMap | null }) {
  const { data: w, isLoading, isError } = useQuery({ queryKey: ["well", code], queryFn: () => api<{ data: WellDetail }>(`wells/${code}`).then((r) => r.data) });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const nums = w
    ? ([
        w.risk !== null && [t("explore.risk"), String(w.risk)],
        w.nearest_building_m !== null && [t("explore.homes"), distance(w.nearest_building_m)],
        w.nearest_water_m !== null && [t("explore.water"), distance(w.nearest_water_m)],
        w.latest_leak_gph !== null && [t("well.leakRate"), `${leak(w.latest_leak_gph)} g/h`],
      ].filter(Boolean) as [string, string][])
    : [];

  return (
    <aside
      aria-label={t("well.dossier")}
      className="anim-rise absolute inset-x-2 bottom-2 z-20 flex max-h-[70%] flex-col overflow-hidden rounded-xl border border-line bg-panel shadow-2xl shadow-black/20 lg:inset-x-auto lg:top-3 lg:right-3 lg:bottom-auto lg:max-h-[calc(100%-24px)] lg:w-[340px]"
    >
      <header className="flex items-start justify-between gap-3 px-4 pt-4">
        <div className="min-w-0">
          <h2 className="font-display text-[24px]">{w?.name ?? " "}</h2>
          {w && (
            <div className="mt-1.5 flex items-center gap-2 text-[13px] text-dim">
              <StatusBadge status={w.status} className="text-[13px] text-text" />
              <span aria-hidden>·</span>
              <span>{w.field ?? t(`origin.${w.origin}`)}</span>
            </div>
          )}
        </div>
        <button type="button" onClick={onClose} aria-label={t("common.close")} className="-mt-1 -mr-1 grid size-8 shrink-0 place-items-center rounded-lg text-dim hover:bg-panel-hover hover:text-text">
          <X className="size-4" />
        </button>
      </header>

      <div className="min-h-0 overflow-y-auto px-4 pt-4 pb-4">
        {isLoading && (
          <div className="flex flex-col gap-3">
            <Skeleton className="aspect-[4/3] w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        )}
        {isError && <p className="py-4 text-[14px] text-dim">{t("well.notFound")}</p>}
        {w && (
          <>
            {w.detection?.sheet && <MapCrop code={w.code} year={w.detection.sheet.year} className="aspect-[4/3] [&_img]:aspect-[4/3]" />}
            {nums.length > 0 && (
              <dl className={`grid gap-3 ${w.detection?.sheet ? "mt-4" : ""}`} style={{ gridTemplateColumns: `repeat(${Math.min(nums.length, 3)}, minmax(0, 1fr))` }}>
                {nums.slice(0, 3).map(([label, value]) => (
                  <div key={label}>
                    <dd className="tnum font-display text-[20px] leading-none">{value}</dd>
                    <dt className="mt-1.5 text-[12.5px] text-dim">{label}</dt>
                  </div>
                ))}
              </dl>
            )}
            {(w.registry || w.screening) && (
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-dim">
                {w.registry && <span className="tnum font-mono text-[12px]">API {w.registry.api}{w.registry.status ? ` · ${w.registry.status}` : ""}</span>}
                {w.screening && <ScreeningBadge value={w.screening} className="text-[13px] text-text" />}
              </div>
            )}
          </>
        )}
      </div>

      <footer className="flex gap-2 border-t border-line p-3">
        <Link href={`/wells/${code}`} className={buttonClass("primary", "md", "flex-1")}>
          {t("explore.openDossier")}
          <ArrowUpRight />
        </Link>
        <button type="button" className={buttonClass("secondary", "icon")} aria-label={t("explore.flyTo")} onClick={() => w && map?.jumpTo({ center: [w.lng, w.lat], zoom: Math.max(map.getZoom(), 16) })}>
          <Crosshair />
        </button>
      </footer>
    </aside>
  );
}
