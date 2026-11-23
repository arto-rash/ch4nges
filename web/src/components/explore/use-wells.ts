"use client";

import { useQuery } from "@tanstack/react-query";
import type { Feature, FeatureCollection, Point } from "geojson";
import { api } from "@/lib/api";
import type { Origin, WellStatus } from "@/lib/types";

interface Compact {
  fields: string[];
  statuses: WellStatus[];
  origins: Origin[];
  rows: [string, string, number, number, number, number, number | null, 0 | 1, 0 | 1][];
}

export interface WellProps {
  code: string;
  name: string;
  status: WellStatus;
  origin: Origin;
  risk: number | null;
  on_map: boolean;
  demo: boolean;
}

const toFC = (r: Compact): FeatureCollection<Point, WellProps> => ({
  type: "FeatureCollection",
  features: r.rows.map(
    ([code, name, lng, lat, s, o, risk, onMap, demo]): Feature<Point, WellProps> => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [lng, lat] },
      properties: { code, name, status: r.statuses[s], origin: r.origins[o], risk, on_map: !!onMap, demo: !!demo },
    }),
  ),
});

const PIPELINE_QS = ["candidate", "confirmed", "monitored", "plugged", "verified", "dismissed"].map((s) => `status[]=${s}`).join("&");

/** Wells found or worked on by CH4NGES (everything except plain registry entries). */
export function usePipelineWells() {
  return useQuery({ queryKey: ["wells", "pipeline"], queryFn: () => api<Compact>(`wells?${PIPELINE_QS}`).then(toFC), staleTime: 60_000 });
}

/**
 * Registry wells in view. The registry is large (over 100,000 wells across the
 * sheets), so it loads per viewport and only from zoom 11, snapped to a coarse
 * grid so small pans reuse the cached answer.
 */
export function useRegistryWells(enabled: boolean, view: { bbox: [number, number, number, number]; zoom: number } | null) {
  const snap = (v: number, up: boolean) => (up ? Math.ceil(v * 20) : Math.floor(v * 20)) / 20;
  const box = view && view.zoom >= 11 ? [snap(view.bbox[0], false), snap(view.bbox[1], false), snap(view.bbox[2], true), snap(view.bbox[3], true)].join(",") : null;
  return useQuery({
    queryKey: ["wells", "registry", box],
    queryFn: () => api<Compact>(`wells?status[]=registered&bbox=${box}`).then(toFC),
    enabled: enabled && !!box,
    staleTime: 10 * 60_000,
    placeholderData: (prev) => prev,
  });
}
