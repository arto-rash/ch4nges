"use client";

import type { FeatureCollection } from "geojson";
import type { GeoJSONSource, GeoJSONSourceSpecification, LayerSpecification } from "maplibre-gl";
import { useEffect } from "react";
import { useMap } from "./base-map";

type FC = FeatureCollection;
const EMPTY: FC = { type: "FeatureCollection", features: [] };

/** Keep a GeoJSON source in sync with `data`. Extra options (clustering) apply on creation. */
export function useGeoJson(id: string, data: FC | null | undefined, opts: Partial<GeoJSONSourceSpecification> = {}) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    if (!map.getSource(id)) map.addSource(id, { type: "geojson", data: data ?? EMPTY, ...opts });
    return () => {
      try {
        if (map.getStyle() && map.getSource(id)) {
          for (const l of map.getStyle().layers) if ("source" in l && l.source === id) map.removeLayer(l.id);
          map.removeSource(id);
        }
      } catch {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, id]);
  useEffect(() => {
    (map?.getSource(id) as GeoJSONSource | undefined)?.setData(data ?? EMPTY);
  }, [map, id, data]);
}

/** Add a layer once; keep its paint, layout and filter in sync after that. */
export function useLayer(spec: LayerSpecification, before?: string) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    if (!map.getLayer(spec.id)) map.addLayer(spec, before && map.getLayer(before) ? before : undefined);
    return () => {
      try {
        if (map.getStyle() && map.getLayer(spec.id)) map.removeLayer(spec.id);
      } catch {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, spec.id]);
  const paint = JSON.stringify("paint" in spec ? spec.paint : {});
  const layout = JSON.stringify("layout" in spec ? spec.layout : {});
  const filter = JSON.stringify("filter" in spec ? (spec.filter ?? null) : null);
  useEffect(() => {
    if (!map?.getLayer(spec.id)) return;
    for (const [k, v] of Object.entries(JSON.parse(paint) as Record<string, unknown>)) map.setPaintProperty(spec.id, k, v);
    for (const [k, v] of Object.entries(JSON.parse(layout) as Record<string, unknown>)) map.setLayoutProperty(spec.id, k, v);
    map.setFilter(spec.id, JSON.parse(filter));
  }, [map, spec.id, paint, layout, filter]);
}
