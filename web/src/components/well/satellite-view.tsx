"use client";

import maplibregl from "maplibre-gl";
import { useEffect } from "react";
import { BaseMap, useMap } from "@/components/map/base-map";
import { SatelliteLayer } from "@/components/map/imagery";

function Pin({ lng, lat }: { lng: number; lat: number }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    const el = document.createElement("div");
    el.style.cssText = "width:22px;height:22px;border-radius:999px;border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.4)";
    const marker = new maplibregl.Marker({ element: el }).setLngLat([lng, lat]).addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, lng, lat]);
  return null;
}

/** Today's satellite view of the same spot, for comparing with the old map crop. */
export function SatelliteView({ lng, lat, className }: { lng: number; lat: number; className?: string }) {
  return (
    <BaseMap className={className} controls={false} options={{ center: [lng, lat], zoom: 17.2, interactive: false, attributionControl: false }}>
      <SatelliteLayer before="road-labels" />
      <Pin lng={lng} lat={lat} />
    </BaseMap>
  );
}
