"use client";

import { useEffect } from "react";
import type { Sheet } from "@/lib/types";
import { useMap } from "./base-map";

/**
 * A historical sheet laid over the map. The image is warped to Web Mercator
 * by the pipeline and clipped to the quadrangle neatline, so its four corners
 * are the WGS84 neatline corners.
 */
export function SheetOverlay({ sheet, opacity, before = "wells-cluster" }: { sheet: Sheet; opacity: number; before?: string }) {
  const map = useMap();
  const id = `sheet-${sheet.slug}`;
  useEffect(() => {
    if (!map) return;
    const [w, s, e, n] = sheet.bounds;
    map.addSource(id, { type: "image", url: sheet.image, coordinates: [[w, n], [e, n], [e, s], [w, s]] });
    const anchor = map.getLayer(before) ? before : map.getLayer("registry-dots") ? "registry-dots" : undefined;
    map.addLayer({ id, type: "raster", source: id, paint: { "raster-opacity": opacity, "raster-fade-duration": 0, "raster-resampling": "linear" } }, anchor);
    return () => {
      try {
        if (map.getStyle() && map.getLayer(id)) map.removeLayer(id);
        if (map.getStyle() && map.getSource(id)) map.removeSource(id);
      } catch {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, id]);
  useEffect(() => {
    if (map?.getLayer(id)) map.setPaintProperty(id, "raster-opacity", opacity);
  }, [map, id, opacity]);
  return null;
}
