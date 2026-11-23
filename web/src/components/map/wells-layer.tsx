"use client";

import type { FeatureCollection, Point } from "geojson";
import type { ExpressionSpecification, GeoJSONSource, MapLayerMouseEvent } from "maplibre-gl";
import { useEffect, useMemo } from "react";
import type { WellProps } from "@/components/explore/use-wells";
import { INK, STATUS_HEX } from "@/lib/colors";
import type { WellStatus } from "@/lib/types";
import { useMap, useMapTheme } from "./base-map";
import { useGeoJson, useLayer } from "./layers";

const statusColor = (theme: "dark" | "light"): ExpressionSpecification => [
  "match",
  ["get", "status"],
  ...(Object.entries(STATUS_HEX[theme]).flat() as string[]),
  STATUS_HEX[theme].registered,
] as unknown as ExpressionSpecification;

export interface Hover {
  code: string;
  name: string;
  status: WellStatus;
  risk: number | null;
  demo: boolean;
  x: number;
  y: number;
}

/**
 * CH4NGES wells, clustered. A cluster's ring turns amber when it holds
 * candidates, so unreviewed wells stand out even zoomed out.
 */
export function WellsLayer({
  data,
  selected,
  onSelect,
  onHover,
}: {
  data: FeatureCollection<Point, WellProps> | undefined;
  selected: string | null;
  onSelect: (code: string) => void;
  onHover: (h: Hover | null) => void;
}) {
  const map = useMap();
  const theme = useMapTheme();
  const ink = INK[theme];
  useGeoJson("wells", data, {
    cluster: true,
    clusterRadius: 30,
    clusterMaxZoom: 10,
    clusterProperties: { cand: ["+", ["case", ["==", ["get", "status"], "candidate"], 1, 0]] },
  });

  useLayer({
    id: "wells-cluster",
    type: "circle",
    source: "wells",
    filter: ["has", "point_count"],
    paint: {
      "circle-color": ink.panel,
      "circle-opacity": 0.94,
      "circle-radius": ["step", ["get", "point_count"], 13, 10, 16, 50, 20, 200, 25],
      "circle-stroke-width": 1.5,
      "circle-stroke-color": ["case", [">", ["get", "cand"], 0], STATUS_HEX[theme].candidate, ink.lineStrong],
    },
  });
  useLayer({
    id: "wells-cluster-count",
    type: "symbol",
    source: "wells",
    filter: ["has", "point_count"],
    layout: { "text-field": ["get", "point_count_abbreviated"], "text-font": ["Noto Sans Bold"], "text-size": 11, "text-allow-overlap": true },
    paint: { "text-color": ink.text },
  });
  useLayer({
    id: "wells-point",
    type: "circle",
    source: "wells",
    filter: ["!", ["has", "point_count"]],
    paint: {
      "circle-color": statusColor(theme),
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 3.5, 13, 5.5, 17, 8],
      "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 8, 1, 15, 2],
      "circle-stroke-color": ink.bg,
    },
  });
  useLayer({
    id: "wells-selected",
    type: "circle",
    source: "wells",
    filter: ["==", ["get", "code"], selected ?? ""],
    paint: {
      "circle-color": "rgba(0,0,0,0)",
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 8, 17, 14],
      "circle-stroke-width": 2,
      "circle-stroke-color": ink.text,
    },
  });

  useEffect(() => {
    if (!map) return;
    const enter = (e: MapLayerMouseEvent) => {
      map.getCanvas().style.cursor = "pointer";
      const f = e.features?.[0];
      if (!f || f.properties.point_count) return onHover(null);
      const p = map.project((f.geometry as Point).coordinates as [number, number]);
      onHover({ code: f.properties.code, name: f.properties.name, status: f.properties.status, risk: f.properties.risk === "null" ? null : Number(f.properties.risk ?? NaN) || null, demo: f.properties.demo === true || f.properties.demo === "true", x: p.x, y: p.y });
    };
    const leave = () => {
      map.getCanvas().style.cursor = "";
      onHover(null);
    };
    const clickPoint = (e: MapLayerMouseEvent) => {
      const code = e.features?.[0]?.properties.code;
      if (code) onSelect(code);
    };
    const clickCluster = async (e: MapLayerMouseEvent) => {
      const f = e.features?.[0];
      if (!f) return;
      const zoom = await (map.getSource("wells") as GeoJSONSource).getClusterExpansionZoom(f.properties.cluster_id);
      map.easeTo({ center: (f.geometry as Point).coordinates as [number, number], zoom: Math.max(zoom, map.getZoom() + 2), duration: 250 });
    };
    map.on("mousemove", "wells-point", enter);
    map.on("mouseleave", "wells-point", leave);
    map.on("mouseenter", "wells-cluster", () => (map.getCanvas().style.cursor = "pointer"));
    map.on("mouseleave", "wells-cluster", leave);
    map.on("click", "wells-point", clickPoint);
    map.on("click", "wells-cluster", clickCluster);
    return () => {
      map.off("mousemove", "wells-point", enter);
      map.off("mouseleave", "wells-point", leave);
      map.off("mouseleave", "wells-cluster", leave);
      map.off("click", "wells-point", clickPoint);
      map.off("click", "wells-cluster", clickCluster);
    };
  }, [map, onSelect, onHover]);

  return null;
}

/** Plain registry wells: small grey dots, no clustering, from zoom 9. */
export function RegistryLayer({ data, onSelect }: { data: FeatureCollection<Point, WellProps> | undefined; onSelect: (code: string) => void }) {
  const map = useMap();
  const theme = useMapTheme();
  useGeoJson("registry", data);
  useLayer(
    {
      id: "registry-dots",
      type: "circle",
      source: "registry",
      minzoom: 11,
      paint: {
        "circle-color": STATUS_HEX[theme].registered,
        "circle-opacity": ["interpolate", ["linear"], ["zoom"], 11, 0.4, 15, 0.85],
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 9, 0.7, 12, 1.4, 14, 2.6, 17, 4.5],
        "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 13, 0, 16, 1],
        "circle-stroke-color": INK[theme].bg,
      },
    },
    "wells-cluster",
  );
  useEffect(() => {
    if (!map) return;
    const click = (e: MapLayerMouseEvent) => {
      if (map.queryRenderedFeatures(e.point, { layers: ["wells-point", "wells-cluster"] }).length) return;
      const code = e.features?.[0]?.properties.code;
      if (code) onSelect(code);
    };
    const enter = () => (map.getCanvas().style.cursor = "pointer");
    const leave = () => (map.getCanvas().style.cursor = "");
    map.on("click", "registry-dots", click);
    map.on("mouseenter", "registry-dots", enter);
    map.on("mouseleave", "registry-dots", leave);
    return () => {
      map.off("click", "registry-dots", click);
      map.off("mouseenter", "registry-dots", enter);
      map.off("mouseleave", "registry-dots", leave);
    };
  }, [map, onSelect]);
  return null;
}

export function useFiltered(data: FeatureCollection<Point, WellProps> | undefined, statuses: WellStatus[], minRisk: number, region?: [number, number, number, number]) {
  return useMemo(() => {
    if (!data) return undefined;
    return {
      ...data,
      features: data.features.filter((f) => {
        if (!statuses.includes(f.properties.status)) return false;
        if (minRisk > 0 && (f.properties.risk ?? 0) < minRisk) return false;
        return true;
      }),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, statuses.join(","), minRisk, region?.join(",")]);
}
