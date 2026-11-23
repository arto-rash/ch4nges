"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Crosshair, X } from "lucide-react";
import type { Map as MlMap } from "maplibre-gl";
import Link from "next/link";
import { useEffect } from "react";
import { MapCrop } from "@/components/well/map-crop";
import { RiskMeter } from "@/components/well/risk";
import { buttonClass } from "@/components/ui/button";
import { DemoTag } from "@/components/ui/demo-tag";
import { Field, Skeleton } from "@/components/ui/panel";
import { ScreeningBadge, StatusBadge } from "@/components/ui/status";
import { api } from "@/lib/api";
import { coord, distance, leak, pct } from "@/lib/format";
import { t } from "@/lib/i18n";
import type { WellDetail } from "@/lib/types";

export function WellDrawer({ code, onClose, map }: { code: string; onClose: () => void; map: MlMap | null }) {
  const { data: w, isLoading, isError } = useQuery({ queryKey: ["well", code], queryFn: () => api<{ data: WellDetail }>(`wells/${code}`).then((r) => r.data) });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (!w || !map) return;
    if (!map.getBounds().contains([w.lng, w.lat])) map.easeTo({ center: [w.lng, w.lat], zoom: Math.max(map.getZoom(), 14), duration: 700 });
  }, [w, map]);

  return (
    <aside
      aria-label={t("well.dossier")}
      className="anim-rise absolute inset-x-2 bottom-2 z-20 flex max-h-[62%] flex-col overflow-hidden rounded-xl border border-line bg-panel shadow-2xl shadow-black/20 lg:inset-x-auto lg:top-3 lg:right-3 lg:bottom-3 lg:max-h-none lg:w-[360px]"
    >
      <header className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <div className="eyebrow">{w ? t(`origin.${w.origin}`) : " "}</div>
          <h2 className="tnum mt-0.5 font-mono text-[17px] font-medium">{code}</h2>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {w && <StatusBadge status={w.status} />}
            {w?.is_demo && <DemoTag />}
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label={t("common.close")} className="grid size-8 shrink-0 place-items-center rounded-lg text-dim hover:bg-panel-hover hover:text-text">
          <X className="size-4" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {isLoading && (
          <div className="flex flex-col gap-3">
            <Skeleton className="aspect-square w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        )}
        {isError && <p className="py-6 text-center text-[13px] text-dim">{t("well.notFound")}</p>}
        {w && (
          <div className="flex flex-col gap-4">
            {w.detection?.sheet && (
              <div>
                <MapCrop code={w.code} year={w.detection.sheet.year} />
                <div className="mt-2 flex justify-between text-[12px] text-dim">
                  <span>{t("well.mapCrop", { year: w.detection.sheet.year })} · {w.detection.sheet.name}</span>
                  {w.detection.confidence !== null && <span className="tnum">{pct(w.detection.confidence)}</span>}
                </div>
              </div>
            )}

            {w.risk !== null && <RiskMeter score={w.risk} />}

            <dl className="divide-y divide-line">
              {w.field && <Field label={t("well.field")} value={w.field} />}
              {w.registry && <Field label={t("well.registry")} value={<span className="tnum font-mono text-[12px]">API {w.registry.api}</span>} />}
              {w.registry?.status && <Field label={t("explore.statuses")} value={w.registry.status} />}
              {w.operator && <Field label={t("well.operator")} value={<span className="line-clamp-1">{w.operator}</span>} />}
              {w.detection && w.origin === "map" && (
                <Field label={t("well.nearestRegistry")} value={w.detection.nearest_registry_m ? distance(w.detection.nearest_registry_m) : t("well.noneWithin", { m: 500 })} />
              )}
              {w.latest_leak_gph !== null && <Field label={t("well.latestLeak")} value={<span className="tnum">{leak(w.latest_leak_gph)} g/h</span>} />}
              {w.screening && <Field label={t("well.screening")} value={<ScreeningBadge value={w.screening} />} />}
              <Field label={t("well.coordinates")} value={<span className="tnum font-mono text-[11.5px]">{coord(w.lat, w.lng)}</span>} />
            </dl>
          </div>
        )}
      </div>

      <footer className="flex gap-2 border-t border-line p-3">
        <Link href={`/wells/${code}`} className={buttonClass("primary", "md", "flex-1")}>
          {t("explore.openDossier")}
          <ArrowUpRight />
        </Link>
        <button
          type="button"
          className={buttonClass("secondary", "icon")}
          aria-label={t("explore.flyTo")}
          onClick={() => w && map?.easeTo({ center: [w.lng, w.lat], zoom: 17, duration: 800 })}
        >
          <Crosshair />
        </button>
      </footer>
    </aside>
  );
}
