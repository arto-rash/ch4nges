"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Camera, Printer, Radio } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { SeriesChart } from "@/components/charts/series-chart";
import { buttonClass } from "@/components/ui/button";
import { DemoTag } from "@/components/ui/demo-tag";
import { Empty, Field, Panel, PanelHeader, Skeleton, Stat } from "@/components/ui/panel";
import { ScreeningBadge, SeverityBadge, StatusBadge, severityColor } from "@/components/ui/status";
import { api } from "@/lib/api";
import { ago, coord, date, dateTime, distance, leak, pct } from "@/lib/format";
import { t } from "@/lib/i18n";
import type { Alert, Reading, WellDetail } from "@/lib/types";
import { Decision } from "./decision";
import { MapCrop } from "./map-crop";
import { RiskBreakdown } from "./risk";
import { SatelliteView } from "./satellite-view";
import { Timeline } from "./timeline";

export function Dossier() {
  const { code } = useParams<{ code: string }>();
  const { data: w, isLoading, isError } = useQuery({ queryKey: ["well", code], queryFn: () => api<{ data: WellDetail }>(`wells/${code}`).then((r) => r.data) });

  if (isLoading) return <DossierSkeleton />;
  if (isError || !w) return <Empty title={t("well.notFound")} action={<Link href="/map" className={buttonClass("secondary")}>{t("nav.explore")}</Link>} className="h-full" />;

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-6 sm:px-8 lg:py-8">
      <div className="no-print flex items-center justify-between">
        <Link href="/map" className="inline-flex items-center gap-1.5 text-[14px] text-dim hover:text-text">
          <ArrowLeft className="size-4" />
          {t("nav.explore")}
        </Link>
        <button type="button" onClick={() => window.print()} className={buttonClass("ghost", "sm")}>
          <Printer />
          {t("common.print")}
        </button>
      </div>

      <header className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="tnum font-display text-[40px] sm:text-[48px]">{w.code}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[14px] text-dim">
            <StatusBadge status={w.status} />
            {w.is_demo && <DemoTag />}
            <span>{[w.region?.name, w.field].filter(Boolean).join(" · ")}</span>
          </div>
        </div>
        <div className="no-print">
          <Decision well={w} />
        </div>
      </header>

      <div className="mt-8">
        <Timeline status={w.status} />
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Panel className="break-inside-avoid overflow-hidden">
            <PanelHeader title={t("well.evidence")} />
            <div className={w.detection?.sheet ? "grid gap-px bg-line sm:grid-cols-2" : "grid"}>
              {w.detection?.sheet && (
                <div className="bg-panel p-3">
                  <MapCrop code={w.code} year={w.detection.sheet.year} />
                  <div className="mt-2.5 flex justify-between text-[13px]">
                    <span className="text-dim">{w.detection.sheet.name} {w.detection.sheet.year}</span>
                    {w.detection.confidence !== null && <span className="tnum">{pct(w.detection.confidence)}</span>}
                  </div>
                </div>
              )}
              <div className="bg-panel p-3">
                <SatelliteView lng={w.lng} lat={w.lat} className={w.detection?.sheet ? "aspect-square overflow-hidden rounded-lg border border-line" : "aspect-[16/9] overflow-hidden rounded-lg border border-line"} />
                <div className="mt-2.5 flex justify-between text-[13px]">
                  <span className="text-dim">{t("well.satelliteNow")} <span className="text-faint">· Esri, Maxar</span></span>
                  {w.detection && w.origin === "map" && (
                    <span className="tnum text-dim">
                      {t("well.nearestRegistry")}: <span className="text-text">{w.detection.nearest_registry_m ? distance(w.detection.nearest_registry_m) : "–"}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </Panel>

          {w.device && <SentinelPanel serial={w.device.serial} battery={w.device.battery_pct} lastSeen={w.device.last_seen_at} />}

          <Panel className="break-inside-avoid">
            <PanelHeader title={t("well.visits")} aside={<span className="tnum text-[13px] text-faint">{w.visits.length}</span>} />
            {w.visits.length === 0 ? (
              <Empty title={t("well.noVisits")} action={<Link href={`/field?well=${w.code}`} className={buttonClass("secondary", "sm")}>{t("well.recordVisit")}</Link>} />
            ) : (
              <ul className="divide-y divide-line">
                {w.visits.map((v) => (
                  <li key={v.id} className="grid gap-3 px-4 py-4 sm:grid-cols-[1fr_auto]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[14px]">
                        <span className="font-semibold">{date(v.visited_at)}</span>
                        {v.by && <span className="text-dim">{v.by}</span>}
                        {v.photo && <Camera className="size-3.5 text-faint" aria-label={t("field.photo")} />}
                      </div>
                      {v.notes && <p className="mt-1 text-[14px] text-dim">{v.notes}</p>}
                    </div>
                    <div className="flex items-center gap-4 sm:justify-end">
                      {v.casing_found === false ? (
                        <span className="text-[13px] text-dim">{t("well.casing")}: {t("common.no")}</span>
                      ) : (
                        <>
                          <span className="tnum text-[15px] font-semibold">{leak(v.leak_rate_gph)} <span className="text-[12px] font-normal text-dim">g/h</span></span>
                          <ScreeningBadge value={v.screening} />
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="flex flex-col gap-4">
          {w.risk !== null && w.risk_factors && (
            <Panel className="break-inside-avoid p-4">
              <h2 className="mb-3 text-[14px] font-semibold">{t("well.riskTitle")}</h2>
              <RiskBreakdown score={w.risk} factors={w.risk_factors} />
            </Panel>
          )}

          <Panel className="break-inside-avoid px-4 py-2">
            <dl className="divide-y divide-line">
              <Field label={t("well.coordinates")} value={<span className="tnum font-mono text-[12px]">{coord(w.lat, w.lng)}</span>} />
              {w.field && <Field label={t("well.field")} value={w.field} />}
              {w.operator && <Field label={t("well.operator")} value={w.operator} />}
              {w.registry && <Field label={t("well.registry")} value={<span className="tnum font-mono text-[12px]">API {w.registry.api}</span>} />}
              {w.registry?.status && <Field label={t("explore.statuses")} value={w.registry.status} />}
              <Field label={t("well.latestLeak")} value={w.latest_leak_gph !== null ? <span className="tnum">{leak(w.latest_leak_gph)} g/h</span> : "–"} />
              <Field label={t("well.screening")} value={<ScreeningBadge value={w.screening} />} />
            </dl>
          </Panel>

          {w.pluggings.map((p, i) => (
            <Panel key={i} className="break-inside-avoid p-4">
              <h2 className="text-[14px] font-semibold">{t("well.plugging")}</h2>
              <p className="mt-0.5 text-[13px] text-dim">{date(p.plugged_at)}{p.operator ? ` · ${p.operator}` : ""}</p>
              <div className="mt-4 grid grid-cols-2 gap-4">
                <Stat label={t("well.before")} value={leak(p.leak_before_gph)} unit="g/h" />
                <Stat label={t("well.after")} value={p.leak_after_gph !== null ? leak(p.leak_after_gph) : t("well.pending")} unit={p.leak_after_gph !== null ? "g/h" : undefined} tone={p.leak_after_gph !== null ? "var(--ok)" : "var(--warning)"} />
              </div>
            </Panel>
          ))}
        </div>
      </div>
    </div>
  );
}

function SentinelPanel({ serial, battery, lastSeen }: { serial: string; battery: number | null; lastSeen: string | null }) {
  const { data } = useQuery({
    queryKey: ["readings", serial, 168],
    queryFn: () => api<{ data: Reading[]; alerts: Alert[] }>(`devices/${serial}/readings?hours=168`),
    refetchInterval: 15_000,
  });
  const series = (data?.data ?? []).map((r) => ({ t: new Date(r.t), v: r.leak_rate_gph }));
  const latest = data?.data.at(-1);
  return (
    <Panel className="break-inside-avoid">
      <PanelHeader
        title={
          <span className="flex items-center gap-2">
            <Radio className="size-4 text-monitored" aria-hidden />
            {t("well.sentinel")} <span className="tnum font-mono text-[12px] font-normal text-dim">{serial}</span>
          </span>
        }
        aside={<Link href={`/monitoring?device=${serial}`} className="text-[13px] text-dim hover:text-text">{t("common.open")}</Link>}
      />
      <div className="grid grid-cols-3 gap-4 px-4 pt-4">
        <Stat label={t("well.leakRate")} value={leak(latest?.leak_rate_gph)} unit="g/h" />
        <Stat label={t("monitoring.battery")} value={battery ?? "–"} unit="%" />
        <Stat label={t("monitoring.lastSeen", { t: "" }).trim()} value={<span className="text-[18px]">{ago(lastSeen)}</span>} />
      </div>
      <div className="px-2 pt-2 pb-3">
        {series.length > 1 ? (
          <SeriesChart
            data={series}
            color="var(--st-monitored)"
            threshold={5}
            thresholdLabel="5 g/h"
            unit="g/h"
            markers={(data?.alerts ?? []).map((a) => ({ t: new Date(a.triggered_at), color: severityColor(a.severity), label: `${dateTime(a.triggered_at)} · ${a.message}` }))}
          />
        ) : (
          <Skeleton className="m-2 h-44" />
        )}
      </div>
      {!!data?.alerts.length && (
        <ul className="divide-y divide-line border-t border-line">
          {data.alerts.slice(-3).reverse().map((a) => (
            <li key={a.id} className="flex items-center gap-3 px-4 py-2.5 text-[13px]">
              <SeverityBadge value={a.severity} />
              <span className="flex-1">{a.message}</span>
              <span className="text-faint">{ago(a.triggered_at)}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function DossierSkeleton() {
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-8">
      <Skeleton className="h-12 w-64" />
      <Skeleton className="mt-8 h-2 w-full" />
      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-96 lg:col-span-2" />
        <Skeleton className="h-96" />
      </div>
    </div>
  );
}
