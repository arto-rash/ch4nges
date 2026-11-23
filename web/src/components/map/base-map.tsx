"use client";

import maplibregl, { type Map as MlMap, type MapOptions } from "maplibre-gl";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { docTheme, useTheme } from "@/lib/theme";
import { buildStyle } from "./style";

const MapCtx = createContext<MlMap | null>(null);
export const useMap = () => useContext(MapCtx);
const ThemeCtx = createContext<"dark" | "light">("dark");
/** The theme the current style was built for, so layers can match their colours. */
export const useMapTheme = () => useContext(ThemeCtx);

/**
 * MapLibre map. Children (layers) render once the style is ready and are
 * re-mounted after a theme swap so their sources and layers come back.
 */
export function BaseMap({
  className,
  children,
  options,
  onReady,
  controls = true,
}: {
  className?: string;
  children?: React.ReactNode;
  options?: Partial<MapOptions>;
  onReady?: (map: MlMap) => void;
  controls?: boolean;
}) {
  const el = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MlMap | null>(null);
  const [styleKey, setStyleKey] = useState(0);
  const [hookTheme] = useTheme();
  const [theme, setTheme] = useState<"dark" | "light">(() => (typeof document === "undefined" ? "dark" : docTheme()));
  const built = useRef<"dark" | "light" | null>(null);

  useEffect(() => {
    if (!el.current) return;
    built.current = theme;
    const m = new maplibregl.Map({
      container: el.current,
      style: buildStyle(theme),
      attributionControl: { compact: true },
      maxPitch: 0,
      dragRotate: false,
      ...options,
    });
    m.touchZoomRotate.disableRotation();
    if (controls) m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
    if (process.env.NODE_ENV !== "production") (window as unknown as { __map?: MlMap }).__map = m;
    m.once("load", () => {
      setMap(m);
      onReady?.(m);
    });
    return () => {
      setMap(null);
      m.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!map) return;
    const next = docTheme();
    if (built.current === next) return;
    built.current = next;
    // diff: false, because a diffed swap drops runtime sources and layers without firing "style.load"
    map.setStyle(buildStyle(next), { diff: false });
    map.once("style.load", () => {
      setTheme(next);
      setStyleKey((k) => k + 1);
    });
  }, [hookTheme, map]);

  return (
    <div className={cn("relative", className)} data-map-ready={map ? "true" : undefined}>
      {/* inline style: maplibre-gl.css sets position: relative on this element and, being unlayered, beats Tailwind utilities */}
      <div ref={el} style={{ position: "absolute", inset: 0 }} />
      <MapCtx.Provider value={map}>
        <ThemeCtx.Provider value={theme}>{map && <MapChildren key={styleKey}>{children}</MapChildren>}</ThemeCtx.Provider>
      </MapCtx.Provider>
    </div>
  );
}

function MapChildren({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
