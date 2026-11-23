"use client";

import { useQuery } from "@tanstack/react-query";
import type { Map as MlMap } from "maplibre-gl";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BaseMap } from "@/components/map/base-map";
import { SatelliteLayer } from "@/components/map/imagery";
import { SheetOverlay } from "@/components/map/sheet-overlay";
import { RegistryLayer, WellsLayer, useFiltered, type Hover } from "@/components/map/wells-layer";
import { api } from "@/lib/api";
import type { Region, Sheet } from "@/lib/types";
import { FiltersPanel } from "./filters-panel";
import { HoverCard } from "./hover-card";
import { useExplore } from "./store";

const WORLD_VIEW = { center: [15, 28] as [number, number], zoom: 1.5 };
import { usePipelineWells, useRegistryWells } from "./use-wells";
import { WellDrawer } from "./well-drawer";

export function Explore() {
  const st = useExplore();
  const router = useRouter();
  const params = useSearchParams();
  const mapRef = useRef<MlMap | null>(null);
  const [hover, setHover] = useState<Hover | null>(null);
  const [inView, setInView] = useState<number | null>(null);
  const [ready, setReady] = useState(false);

  const regions = useQuery({ queryKey: ["regions"], queryFn: () => api<{ data: Region[] }>("regions").then((r) => r.data) });
  const sheets = useQuery({ queryKey: ["sheets"], queryFn: () => api<{ data: Sheet[] }>("sheets").then((r) => r.data) });
  const pipeline = usePipelineWells();
  const [view, setView] = useState<{ bbox: [number, number, number, number]; zoom: number } | null>(null);
  const registry = useRegistryWells(st.registry, view);
  const filtered = useFiltered(pipeline.data, st.statuses, st.minRisk);

  const region = regions.data?.find((r) => r.slug === st.region);

  // ?region= from the command palette or a link
  useEffect(() => {
    const slug = params.get("region");
    if (slug && slug !== st.region) st.set({ region: slug, selected: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const fit = useCallback((r: Region | undefined, animate = true) => {
    const map = mapRef.current;
    if (!map) return;
    const left = window.innerWidth >= 1024 ? 340 : 20;
    if (!r) {
      // the inhabited world, framed to the right of the filters panel
      map.fitBounds([[-165, -45], [175, 70]], { padding: { top: 20, bottom: 20, left, right: 20 }, duration: animate ? 400 : 0 });
      return;
    }
    const [w, s, e, n] = r.bounds;
    map.fitBounds([[w, s], [e, n]], { padding: { top: 40, bottom: 40, left, right: 40 }, duration: animate ? 300 : 0 });
  }, []);

  useEffect(() => {
    if (ready) fit(region, false);
    // only when the region changes, not on every data refresh
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [region?.slug, ready]);

  const countInView = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const b = map.getBounds();
    setView({ bbox: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()], zoom: map.getZoom() });
    if (!filtered) return;
    setInView(filtered.features.filter((f) => b.contains(f.geometry.coordinates as [number, number])).length);
  }, [filtered]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    countInView();
    map.on("moveend", countInView);
    return () => {
      map.off("moveend", countInView);
    };
  }, [countInView, ready]);

  const select = useCallback((code: string) => useExplore.getState().set({ selected: code }), []);
  const regionSheets = useMemo(() => sheets.data?.filter((s) => !region || s.region === region.slug) ?? [], [sheets.data, region]);

  return (
    <div className="relative h-full min-h-[480px]">
      <BaseMap
        className="absolute inset-0"
        options={{ center: WORLD_VIEW.center, zoom: WORLD_VIEW.zoom, minZoom: 0.8 }}
        onReady={(m) => {
          mapRef.current = m;
          setReady(true);
        }}
      >
        {st.basemap === "satellite" && <SatelliteLayer />}
        <WellsLayer data={filtered} selected={st.selected} onSelect={select} onHover={setHover} />
        {st.registry && <RegistryLayer data={registry.data} onSelect={select} />}
        {st.overlay && sheets.data?.map((s) => <SheetOverlay key={s.slug} sheet={s} opacity={st.opacity} before="registry-dots" />)}
      </BaseMap>

      <FiltersPanel
        regions={regions.data ?? []}
        sheets={regionSheets}
        counts={pipeline.data}
        inView={inView}
        loading={pipeline.isLoading}
        onRegion={(slug) => {
          st.set({ region: slug, selected: null });
          router.replace("/map", { scroll: false });
          fit(regions.data?.find((r) => r.slug === slug));
        }}
      />

      {hover && !st.selected && <HoverCard hover={hover} />}
      {st.selected && <WellDrawer code={st.selected} onClose={() => st.set({ selected: null })} map={mapRef.current} />}
    </div>
  );
}
