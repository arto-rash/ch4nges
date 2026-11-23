"use client";

import type { MapMouseEvent } from "maplibre-gl";
import { useEffect } from "react";
import { useMap, useMapTheme } from "./base-map";
import { useLayer } from "./layers";
import { registerPmtiles } from "./world-wells";

/** Oil and gas fields, offshore platforms and gas flares worldwide (OGIM). */
export const INFRA_TILES = "/tiles/infra.pmtiles";
const SOURCE = "infra";

export const INFRA_HEX = {
  dark: { field: "#8f8a7e", platform: "#9db4cc", flare: "#e0784a" },
  light: { field: "#7a7468", platform: "#3f6f9e", flare: "#c2522a" },
} as const;

export type InfraPick =
  | { kind: "field"; name: string | null; country: string | null; offshore: boolean; area: number | null }
  | { kind: "platform"; name: string | null; country: string | null; operator: string | null; status: string | null; year: number | null }
  | { kind: "flare"; country: string | null; volume: number | null };

export function InfraLayers({ fields, flares, onPick, before = "world-wells" }: { fields: boolean; flares: boolean; onPick: (p: InfraPick | null) => void; before?: string }) {
  const map = useMap();
  const theme = useMapTheme();
  const hex = INFRA_HEX[theme];

  useEffect(() => {
    if (!map) return;
    registerPmtiles();
    if (!map.getSource(SOURCE)) {
      map.addSource(SOURCE, { type: "vector", url: `pmtiles://${window.location.origin}${INFRA_TILES}`, attribution: "Fields, platforms, flares: OGIM v3.0, EDF, CC BY 4.0" });
    }
    return () => {
      try {
        if (map.getStyle() && map.getSource(SOURCE)) {
          for (const l of map.getStyle().layers) if ("source" in l && l.source === SOURCE) map.removeLayer(l.id);
          map.removeSource(SOURCE);
        }
      } catch {}
    };
  }, [map]);

  const anchor = map?.getLayer(before) ? before : "wells-cluster";
  const show = (on: boolean) => (on ? "visible" : "none") as "visible" | "none";
  useLayer({ id: "infra-fields-fill", type: "fill", source: SOURCE, "source-layer": "fields", layout: { visibility: show(fields) }, paint: { "fill-color": hex.field, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 1, 0.24, 8, 0.14, 12, 0.1] } }, anchor);
  useLayer({ id: "infra-fields-line", type: "line", source: SOURCE, "source-layer": "fields", layout: { visibility: show(fields) }, paint: { "line-color": hex.field, "line-opacity": 0.55, "line-width": ["interpolate", ["linear"], ["zoom"], 3, 0.4, 10, 1] } }, anchor);
  useLayer(
    {
      id: "infra-fields-label",
      type: "symbol",
      source: SOURCE,
      "source-layer": "fields",
      minzoom: 7,
      filter: ["has", "n"],
      layout: { visibility: show(fields), "text-field": ["get", "n"], "text-font": ["Noto Sans Regular"], "text-size": 11, "text-transform": "uppercase", "text-letter-spacing": 0.12 },
      paint: { "text-color": hex.field, "text-halo-color": theme === "dark" ? "#0e0f10" : "#f5f5f3", "text-halo-width": 1.2 },
    },
    anchor,
  );
  useLayer(
    {
      id: "infra-platforms",
      type: "circle",
      source: SOURCE,
      "source-layer": "platforms",
      layout: { visibility: show(fields) },
      paint: { "circle-color": theme === "dark" ? "#0e0f10" : "#f5f5f3", "circle-stroke-color": hex.platform, "circle-stroke-width": 1.2, "circle-radius": ["interpolate", ["linear"], ["zoom"], 2, 1.5, 8, 3, 13, 5] },
    },
    anchor,
  );
  useLayer(
    {
      id: "infra-flares",
      type: "circle",
      source: SOURCE,
      "source-layer": "flares",
      layout: { visibility: show(flares) },
      paint: {
        "circle-color": hex.flare,
        "circle-opacity": 0.75,
        // area follows the flared volume (million cubic feet a year)
        "circle-radius": ["interpolate", ["linear"], ["sqrt", ["coalesce", ["get", "v"], 1]], 0, 1.5, 10, 4, 60, 11],
        "circle-stroke-width": 0,
      },
    },
    anchor,
  );

  useEffect(() => {
    if (!map) return;
    // one handler, in priority order, so a platform inside a field opens the platform
    const order = ["infra-flares", "infra-platforms", "infra-fields-fill"];
    const click = (e: MapMouseEvent) => {
      const wells = ["wells-point", "wells-cluster", "world-wells"].filter((l) => map.getLayer(l));
      if (wells.length && map.queryRenderedFeatures(e.point, { layers: wells }).length) return;
      const layers = order.filter((l) => map.getLayer(l) && map.getLayoutProperty(l, "visibility") !== "none");
      const f = layers.length ? map.queryRenderedFeatures(e.point, { layers }).sort((a, b) => order.indexOf(a.layer.id) - order.indexOf(b.layer.id))[0] : undefined;
      if (!f) return;
      const p = f.properties as Record<string, string | number | undefined>;
      const s = (k: string) => (p[k] as string) || null;
      if (f.sourceLayer === "fields") onPick({ kind: "field", name: s("n"), country: s("c"), offshore: p.off === 1, area: p.a ? Number(p.a) : null });
      else if (f.sourceLayer === "platforms") onPick({ kind: "platform", name: s("n"), country: s("c"), operator: s("op"), status: s("s"), year: p.y ? Number(p.y) : null });
      else if (f.sourceLayer === "flares") onPick({ kind: "flare", country: s("c"), volume: p.v ? Number(p.v) : null });
    };
    const enter = () => (map.getCanvas().style.cursor = "pointer");
    const leave = () => (map.getCanvas().style.cursor = "");
    map.on("click", click);
    for (const l of ["infra-flares", "infra-platforms"]) {
      map.on("mouseenter", l, enter);
      map.on("mouseleave", l, leave);
    }
    return () => {
      map.off("click", click);
      for (const l of ["infra-flares", "infra-platforms"]) {
        map.off("mouseenter", l, enter);
        map.off("mouseleave", l, leave);
      }
    };
  }, [map, onPick]);

  return null;
}
