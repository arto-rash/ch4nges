"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import type { FeatureCollection, Point } from "geojson";
import type { Map as MlMap } from "maplibre-gl";
import { ChevronDown, ScanSearch } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { usePipelineWells, useRegistryWells } from "@/components/explore/use-wells";
import { BaseMap } from "@/components/map/base-map";
import { useGeoJson, useLayer } from "@/components/map/layers";
import { SheetOverlay } from "@/components/map/sheet-overlay";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/page-header";
import { Panel } from "@/components/ui/panel";
import { ApiError, api } from "@/lib/api";
import { num } from "@/lib/format";
import { m, t } from "@/lib/i18n";
import type { Sheet } from "@/lib/types";

type Det = { lon: number; lat: number; confidence: number };

const pct = (v: number) => `${Math.round(v * 100)}%`;

export function Detector() {
  const sheets = useQuery({ queryKey: ["sheets"], queryFn: () => api<{ data: Sheet[] }>("sheets").then((r) => r.data) });
  const [slug, setSlug] = useState<string | null>(null);
  const sheet = sheets.data?.find((s) => s.slug === slug) ?? sheets.data?.[0];
  const all = sheets.data ?? [];
  const totals = useMemo(() => {
    const ms = all.map((s) => s.metrics).filter(Boolean) as NonNullable<Sheet["metrics"]>[];
    const det = ms.reduce((a, b) => a + b.detections, 0);
    const matched = ms.reduce((a, b) => a + b.matched_to_registry, 0);
    const base = ms.reduce((a, b) => a + b.random_point_match_rate * b.detections, 0) / (det || 1);
    return { det, matched, rate: matched / (det || 1), base, unmatched: ms.reduce((a, b) => a + b.unmatched, 0) };
  }, [all]);

  return (
    <div className="wrap pt-12 pb-20 lg:pt-16">
      <PageHeader kicker={t("detector.kicker")} title={t("detector.title")} />

      <div className="mt-12 grid grid-cols-2 border-y border-line lg:grid-cols-4">
        <Big value={num(totals.det)} label={t("detector.detections")} />
        <Big value={pct(totals.rate)} label={t("detector.matchedShort")} />
        <Big value={pct(totals.base)} label={t("detector.baselineShort")} muted />
        <Big value={num(totals.unmatched)} label={t("detector.unmatched")} accent />
      </div>

      <ol className="mt-10 mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium tracking-[0.2em] text-dim uppercase" aria-label={t("detector.howTitle")}>
        {m.detector.how.map((step, i) => (
          <li key={step} className="flex items-center gap-3">
            <span className="tnum text-amber">0{i + 1}</span>
            <span>{step}</span>
            {i < m.detector.how.length - 1 && <span className="block h-px w-6 bg-line-strong" aria-hidden />}
          </li>
        ))}
      </ol>

      {sheet && <SheetViewer sheet={sheet} sheets={all} onSheet={setSlug} />}

      <Panel className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[680px] text-[14px]">
          <thead>
            <tr className="border-b border-line text-left text-[12.5px] text-dim">
              <th className="px-4 py-3 font-medium">{t("detector.sheets")}</th>
              <th className="px-4 py-3 text-right font-medium">{t("detector.detections")}</th>
              <th className="px-4 py-3 text-right font-medium">{t("detector.matchedShort")}</th>
              <th className="px-4 py-3 text-right font-medium">{t("detector.baselineShort")}</th>
              <th className="px-4 py-3 text-right font-medium">{t("detector.recall")}</th>
              <th className="px-4 py-3 text-right font-medium">{t("detector.unmatched")}</th>
            </tr>
          </thead>
          <tbody className="tnum">
            {all.map((s) => {
              const mt = s.metrics as (NonNullable<Sheet["metrics"]> & { recall_pre1953?: { within_match_radius: number; wells: number } }) | null;
              return (
                <tr key={s.slug} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">
                    <span className="font-semibold">{s.name}</span> <span className="text-dim">{s.year} · 1:{num(s.scale)}</span>
                  </td>
                  <td className="px-4 py-3 text-right">{num(mt?.detections)}</td>
                  <td className="px-4 py-3 text-right font-semibold">{mt ? pct(mt.match_rate) : "–"}</td>
                  <td className="px-4 py-3 text-right text-dim">{mt ? pct(mt.random_point_match_rate) : "–"}</td>
                  <td className="px-4 py-3 text-right">{mt?.recall_pre1953 ? <span title={`${mt.recall_pre1953.wells} wells`}>{pct(mt.recall_pre1953.within_match_radius)}</span> : "–"}</td>
                  <td className="px-4 py-3 text-right font-semibold text-candidate">{num(mt?.unmatched)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>
      <p className="mt-3 text-[13px] text-faint">{t("detector.honestBody")} USGS Historical Topographic Map Collection · CalGEM WellSTAR.</p>
    </div>
  );
}

function Big({ value, label, accent, muted }: { value: string; label: string; accent?: boolean; muted?: boolean }) {
  return (
    <div className="border-line px-0 py-7 odd:pr-6 even:border-l even:pl-6 lg:border-l lg:px-8 lg:first:border-l-0 lg:first:pl-0">
      <div className={`numeral text-[clamp(44px,4.4vw,64px)] ${accent ? "text-amber" : muted ? "text-dim" : ""}`}>{value}</div>
      <div className="mt-4 text-[10.5px] tracking-[0.2em] text-dim uppercase">{label}</div>
    </div>
  );
}

function SheetViewer({ sheet, sheets, onSheet }: { sheet: Sheet; sheets: Sheet[]; onSheet: (s: string) => void }) {
  const mapRef = useRef<MlMap | null>(null);
  const [opacity, setOpacity] = useState(0.9);
  const [live, setLive] = useState<Det[]>([]);
  const pipeline = usePipelineWells();
  const [view, setView] = useState<{ bbox: [number, number, number, number]; zoom: number } | null>(null);
  const registry = useRegistryWells(true, view);
  const scan = useMutation({
    mutationFn: () => {
      const b = mapRef.current!.getBounds();
      return api<{ detections: Det[] }>(`sheets/${sheet.slug}/detect`, { body: { west: b.getWest(), south: b.getSouth(), east: b.getEast(), north: b.getNorth() } });
    },
    onSuccess: (r) => {
      setLive(r.detections);
      toast.success(t("detector.scanResult", { n: r.detections.length }));
    },
    onError: (e) => toast.error(e instanceof ApiError && e.status === 422 ? t("detector.scanTooLarge") : t("detector.scanUnavailable")),
  });

  const [w, s, e, n] = sheet.bounds;
  return (
    <Panel className="mt-6 overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-3 py-2.5">
        <label className="relative">
          <span className="sr-only">{t("detector.sheets")}</span>
          <select
            value={sheet.slug}
            onChange={(e) => {
              const v = e.target.value;
              onSheet(v);
              setLive([]);
              const sh = sheets.find((x) => x.slug === v);
              if (sh && mapRef.current) mapRef.current.fitBounds([[sh.bounds[0], sh.bounds[1]], [sh.bounds[2], sh.bounds[3]]], { padding: 20, duration: 0 });
            }}
            className="h-8 appearance-none rounded-lg border border-line bg-bg-sunken pr-8 pl-3 text-[13px] font-medium text-text hover:border-line-strong"
          >
            {sheets.map((x) => (
              <option key={x.slug} value={x.slug}>
                {x.name} {x.year}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-2 right-2.5 size-4 text-dim" aria-hidden />
        </label>
        <div className="flex w-40 items-center gap-2">
          <Slider label={t("explore.opacity")} value={Math.round(opacity * 100)} onChange={(v) => setOpacity(v / 100)} />
        </div>
        <div className="ml-auto flex items-center gap-4 text-[12.5px] text-dim">
          <Key color="var(--st-registered)" label={t("detector.legendMatched")} />
          <Key color="var(--st-candidate)" label={t("detector.legendUnmatched")} />
          {live.length > 0 && <Key color="var(--st-monitored)" label={`${t("detector.legendLive")} · ${live.length}`} ring />}
          <Button variant="primary" size="sm" onClick={() => scan.mutate()} disabled={scan.isPending}>
            <ScanSearch />
            {scan.isPending ? t("detector.scanning") : t("detector.scan")}
          </Button>
        </div>
      </div>
      <BaseMap
        className="h-[560px]"
        options={{ bounds: [[w, s], [e, n]], fitBoundsOptions: { padding: 20 }, maxZoom: 18 }}
        onReady={(mm) => {
          mapRef.current = mm;
          const update = () => {
            const b = mm.getBounds();
            setView({ bbox: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()], zoom: mm.getZoom() });
          };
          update();
          mm.on("moveend", update);
        }}
      >
        {sheets.map((sh) => <SheetOverlay key={sh.slug} sheet={sh} opacity={opacity} before="det-matched" />)}
        <DetectionLayers pipeline={pipeline.data} registry={registry.data} live={live} />
      </BaseMap>
    </Panel>
  );
}

function Key({ color, label, ring }: { color: string; label: string; ring?: boolean }) {
  return (
    <span className="hidden items-center gap-1.5 md:flex">
      <span className="size-2.5 rounded-full" style={ring ? { border: `2px solid ${color}` } : { background: color }} aria-hidden />
      {label}
    </span>
  );
}

function DetectionLayers({ pipeline, registry, live }: { pipeline?: FeatureCollection<Point, { code: string; origin: string; on_map: boolean; demo: boolean }>; registry?: FeatureCollection<Point, { on_map: boolean }>; live: Det[] }) {
  const matched = useMemo(() => registry && { ...registry, features: registry.features.filter((f) => f.properties.on_map) }, [registry]);
  const unmatched = useMemo(() => pipeline && { ...pipeline, features: pipeline.features.filter((f) => f.properties.origin === "map" && !f.properties.demo) }, [pipeline]);
  const liveFc = useMemo<FeatureCollection>(() => ({ type: "FeatureCollection", features: live.map((d) => ({ type: "Feature", geometry: { type: "Point", coordinates: [d.lon, d.lat] }, properties: { c: d.confidence } })) }), [live]);
  useGeoJson("det-matched", matched as FeatureCollection | undefined);
  useGeoJson("det-unmatched", unmatched as FeatureCollection | undefined);
  useGeoJson("det-live", liveFc);
  useLayer({ id: "det-matched", type: "circle", source: "det-matched", paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 2, 16, 7], "circle-color": "rgba(0,0,0,0)", "circle-stroke-color": "#5d6673", "circle-stroke-width": 1.5 } });
  useLayer({ id: "det-unmatched", type: "circle", source: "det-unmatched", paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 3, 16, 8], "circle-color": "rgba(0,0,0,0)", "circle-stroke-color": "#e8a44a", "circle-stroke-width": 2.5 } });
  useLayer({ id: "det-live", type: "circle", source: "det-live", paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 4, 16, 11], "circle-color": "rgba(0,0,0,0)", "circle-stroke-color": "#1a8ca3", "circle-stroke-width": 2 } });
  return null;
}
