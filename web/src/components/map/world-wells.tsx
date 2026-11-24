"use client";

import type { ExpressionSpecification, MapLayerMouseEvent } from "maplibre-gl";
import maplibregl from "maplibre-gl";
import { Protocol } from "pmtiles";
import { useEffect } from "react";
import { useMap, useMapTheme } from "./base-map";
import { useLayer } from "./layers";

/** Registered wells worldwide, from EDF's OGIM database, as vector tiles. */
export const WORLD_TILES = "/tiles/wells.pmtiles";
export const WORLD_STATS = "/tiles/wells-stats.json";
export const WORLD_SOURCE = "world";
export const WORLD_LAYER = "world-wells";

/** Status bins in the tiles (see ml/pipeline/world_wells.py). */
export const WORLD_STATUSES = ["abandoned", "inactive", "active", "other"] as const;
export type WorldStatus = (typeof WORLD_STATUSES)[number];

export const WORLD_HEX: Record<"dark" | "light", Record<WorldStatus, string>> = {
  // abandoned and idle wells are the ones that leak: they get the light, warm tones
  dark: { abandoned: "#e6d3ad", inactive: "#9db4cc", active: "#5d6671", other: "#3f454d" },
  light: { abandoned: "#8a5a17", inactive: "#3f6f9e", active: "#9aa1a9", other: "#c3c7cc" },
};

export interface WorldWell {
  id: number;
  name: string | null;
  status: WorldStatus;
  orphan: boolean;
  operator: string | null;
  country: string | null;
  state: string | null;
  spud: number | null;
  offshore: boolean;
  source: "ogim" | "osm" | "pasa";
  lng: number;
  lat: number;
}

let registered = false;
/** MapLibre reads pmtiles:// URLs through the pmtiles library; register once per page. */
export function registerPmtiles() {
  if (registered) return;
  maplibregl.addProtocol("pmtiles", new Protocol().tile);
  registered = true;
}

export function WorldWellsLayer({ statuses, onPick, before = "wells-cluster" }: { statuses: WorldStatus[]; onPick: (w: WorldWell | null) => void; before?: string }) {
  const map = useMap();
  const theme = useMapTheme();

  useEffect(() => {
    if (!map) return;
    registerPmtiles();
    if (!map.getSource(WORLD_SOURCE)) {
      map.addSource(WORLD_SOURCE, {
        type: "vector",
        url: `pmtiles://${window.location.origin}${WORLD_TILES}`,
        attribution: "Wells: OGIM v3.0, Environmental Defense Fund, CC BY 4.0; OpenStreetMap contributors, ODbL; Petroleum Agency SA",
      });
    }
    return () => {
      try {
        if (map.getStyle() && map.getSource(WORLD_SOURCE)) {
          for (const l of map.getStyle().layers) if ("source" in l && l.source === WORLD_SOURCE) map.removeLayer(l.id);
          map.removeSource(WORLD_SOURCE);
        }
      } catch {}
    };
  }, [map]);

  const hex = WORLD_HEX[theme];
  const color = ["match", ["get", "s"], ...WORLD_STATUSES.flatMap((s) => [s, hex[s]]), hex.other] as unknown as ExpressionSpecification;
  useLayer(
    {
      id: WORLD_LAYER,
      type: "circle",
      source: WORLD_SOURCE,
      "source-layer": "wells",
      filter: ["in", ["get", "s"], ["literal", statuses]],
      paint: {
        "circle-color": color,
        "circle-opacity": ["interpolate", ["linear"], ["zoom"], 1, 0.55, 6, 0.7, 12, 0.9],
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 0.6, 5, 1, 9, 1.6, 12, 2.6, 15, 4.5, 17, 6],
        "circle-stroke-width": ["case", ["==", ["get", "o"], 1], 1, 0],
        // orphan wells: a thin ring in the text colour (amber is kept for CH4NGES candidates)
        "circle-stroke-color": theme === "dark" ? "#f4f4f2" : "#111213",
      },
    },
    before,
  );

  useEffect(() => {
    if (!map) return;
    const click = (e: MapLayerMouseEvent) => {
      if (map.getLayer("wells-point") && map.queryRenderedFeatures(e.point, { layers: ["wells-point", "wells-cluster"] }).length) return;
      const f = e.features?.[0];
      if (!f || f.geometry.type !== "Point") return;
      const p = f.properties as Record<string, string | number | undefined>;
      const [lng, lat] = f.geometry.coordinates;
      onPick({
        id: Number(p.id),
        name: (p.n as string) || null,
        status: (p.s as WorldStatus) ?? "other",
        orphan: p.o === 1,
        operator: (p.op as string) || null,
        country: (p.c as string) || null,
        state: (p.st as string) || null,
        spud: p.y ? Number(p.y) : null,
        offshore: p.off === 1,
        source: ((p.src as string) || "ogim") as WorldWell["source"],
        lng,
        lat,
      });
    };
    const enter = () => (map.getCanvas().style.cursor = "pointer");
    const leave = () => (map.getCanvas().style.cursor = "");
    map.on("click", WORLD_LAYER, click);
    map.on("mouseenter", WORLD_LAYER, enter);
    map.on("mouseleave", WORLD_LAYER, leave);
    return () => {
      map.off("click", WORLD_LAYER, click);
      map.off("mouseenter", WORLD_LAYER, enter);
      map.off("mouseleave", WORLD_LAYER, leave);
    };
  }, [map, onPick]);

  return null;
}
