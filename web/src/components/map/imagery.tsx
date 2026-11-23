"use client";

import { useEffect } from "react";
import { useMap } from "./base-map";

/**
 * Satellite imagery under roads and labels. Esri World Imagery is sharp enough
 * at zoom 17 to 18 to see well pads and pump jacks; it needs an Esri licence
 * for production use (see docs/DATA.md).
 */
const SAT = {
  tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
  maxzoom: 19,
  attribution: "Imagery © Esri, Maxar, Earthstar Geographics",
};

export function SatelliteLayer({ before = "road-labels", opacity = 1 }: { before?: string; opacity?: number }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    map.addSource("sat", { type: "raster", tiles: SAT.tiles, tileSize: 256, maxzoom: SAT.maxzoom, attribution: SAT.attribution });
    map.addLayer({ id: "sat", type: "raster", source: "sat", paint: { "raster-fade-duration": 150, "raster-opacity": opacity } }, map.getLayer(before) ? before : undefined);
    return () => {
      try {
        if (map.getStyle() && map.getLayer("sat")) map.removeLayer("sat");
        if (map.getStyle() && map.getSource("sat")) map.removeSource("sat");
      } catch {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, before]);
  useEffect(() => {
    if (map?.getLayer("sat")) map.setPaintProperty("sat", "raster-opacity", opacity);
  }, [map, opacity]);
  return null;
}
