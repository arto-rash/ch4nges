import type { StyleSpecification } from "maplibre-gl";

/** Base map in the Dusk palette, built in code on OpenFreeMap tiles (no API key). */
const PALETTE = {
  dark: {
    land: "#11151a", water: "#0a1016", waterLine: "#1a2630", green: "#131a17", farmland: "#14171a",
    road: "#20262e", roadMajor: "#2a313a", building: "#181d23", border: "#4b5360", label: "#8f939a", labelHalo: "#0b0e12", rail: "#252b33",
  },
  light: {
    land: "#efebe3", water: "#c6d4dc", waterLine: "#a9bcc7", green: "#e2e4d4", farmland: "#ebe6da",
    road: "#ffffff", roadMajor: "#fbf7ee", building: "#e2dcd1", border: "#7b7468", label: "#4f5259", labelHalo: "#f6f3ed", rail: "#d6d0c4",
  },
};

export type Basemap = "map" | "satellite";

export function buildStyle(theme: "dark" | "light"): StyleSpecification {
  const c = PALETTE[theme];
  const name = ["coalesce", ["get", "name:en"], ["get", "name:latin"], ["get", "name"]];
  return {
    version: 8,
    glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources: {
      omt: { type: "vector", url: "https://tiles.openfreemap.org/planet", attribution: "© OpenFreeMap © OpenStreetMap contributors" },
    },
    layers: [
      { id: "bg", type: "background", paint: { "background-color": c.land } },
      {
        id: "landcover",
        type: "fill",
        source: "omt",
        "source-layer": "landcover",
        filter: ["in", ["get", "class"], ["literal", ["wood", "grass", "farmland"]]],
        paint: { "fill-color": ["match", ["get", "class"], "farmland", c.farmland, c.green], "fill-opacity": 0.9 },
      },
      { id: "water", type: "fill", source: "omt", "source-layer": "water", paint: { "fill-color": c.water } },
      {
        id: "waterway",
        type: "line",
        source: "omt",
        "source-layer": "waterway",
        minzoom: 8,
        paint: { "line-color": c.waterLine, "line-width": ["interpolate", ["linear"], ["zoom"], 8, 0.5, 14, 2] },
      },
      {
        id: "buildings",
        type: "fill",
        source: "omt",
        "source-layer": "building",
        minzoom: 13,
        paint: { "fill-color": c.building, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 13, 0, 14.5, 1] },
      },
      {
        id: "roads-minor",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        minzoom: 12,
        filter: ["in", ["get", "class"], ["literal", ["minor", "service", "tertiary", "track"]]],
        paint: { "line-color": c.road, "line-width": ["interpolate", ["linear"], ["zoom"], 12, 0.4, 16, 3] },
      },
      {
        id: "roads",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        minzoom: 5,
        filter: ["in", ["get", "class"], ["literal", ["motorway", "trunk", "primary", "secondary"]]],
        paint: { "line-color": c.roadMajor, "line-width": ["interpolate", ["linear"], ["zoom"], 5, 0.4, 10, 1.2, 16, 6] },
      },
      {
        id: "rail",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        minzoom: 10,
        filter: ["==", ["get", "class"], "rail"],
        paint: { "line-color": c.rail, "line-width": 1, "line-dasharray": [3, 2] },
      },
      {
        id: "border",
        type: "line",
        source: "omt",
        "source-layer": "boundary",
        filter: ["all", ["<=", ["get", "admin_level"], 4], ["!=", ["get", "maritime"], 1]],
        paint: { "line-color": c.border, "line-width": ["interpolate", ["linear"], ["zoom"], 3, 0.4, 10, 1], "line-dasharray": [3, 2], "line-opacity": 0.6 },
      },
      {
        id: "road-labels",
        type: "symbol",
        source: "omt",
        "source-layer": "transportation_name",
        minzoom: 13,
        layout: { "symbol-placement": "line", "text-field": name as never, "text-font": ["Noto Sans Regular"], "text-size": 10.5 },
        paint: { "text-color": c.label, "text-halo-color": c.labelHalo, "text-halo-width": 1.2 },
      },
      {
        id: "places",
        type: "symbol",
        source: "omt",
        "source-layer": "place",
        filter: ["in", ["get", "class"], ["literal", ["city", "town", "village", "suburb"]]],
        minzoom: 4,
        layout: {
          "text-field": name as never,
          "text-font": ["Noto Sans Regular"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 5, ["match", ["get", "class"], "city", 12, 10], 12, ["match", ["get", "class"], "city", 15, 12]],
          "text-letter-spacing": 0.03,
          "text-max-width": 8,
        },
        paint: { "text-color": c.label, "text-halo-color": c.labelHalo, "text-halo-width": 1.3 },
      },
    ],
  } as StyleSpecification;
}

export const WORLD_START: [[number, number], [number, number]] = [
  [-125, 20],
  [55, 50],
];
