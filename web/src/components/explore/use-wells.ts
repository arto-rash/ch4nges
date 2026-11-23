"use client";

import { useQuery } from "@tanstack/react-query";
import type { Feature, FeatureCollection, Point } from "geojson";
import { api } from "@/lib/api";
import type { Origin, WellStatus } from "@/lib/types";

interface Compact {
  fields: string[];
  statuses: WellStatus[];
  origins: Origin[];
  rows: [string, number, number, number, number, number | null, 0 | 1, 0 | 1][];
}

export interface WellProps {
  code: string;
  status: WellStatus;
  origin: Origin;
  risk: number | null;
  on_map: boolean;
  demo: boolean;
}

const toFC = (r: Compact): FeatureCollection<Point, WellProps> => ({
  type: "FeatureCollection",
  features: r.rows.map(
    ([code, lng, lat, s, o, risk, onMap, demo]): Feature<Point, WellProps> => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [lng, lat] },
      properties: { code, status: r.statuses[s], origin: r.origins[o], risk, on_map: !!onMap, demo: !!demo },
    }),
  ),
});

const PIPELINE_QS = ["candidate", "confirmed", "monitored", "plugged", "verified", "dismissed"].map((s) => `status[]=${s}`).join("&");

/** Wells found or worked on by CH4NGES (everything except plain registry entries). */
export function usePipelineWells() {
  return useQuery({ queryKey: ["wells", "pipeline"], queryFn: () => api<Compact>(`wells?${PIPELINE_QS}`).then(toFC), staleTime: 60_000 });
}

/** Every well in the official registry: large, so loaded only when the layer is on. */
export function useRegistryWells(enabled: boolean) {
  return useQuery({ queryKey: ["wells", "registry"], queryFn: () => api<Compact>("wells?status[]=registered").then(toFC), enabled, staleTime: 10 * 60_000 });
}
