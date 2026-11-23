import type { StyleSpecification } from "maplibre-gl";

/**
 * Base map in the Cinematic palette, built in code on OpenFreeMap tiles (no API key).
 * Land sits a clear step above the water so continents read at world zoom;
 * country borders are solid, state borders dashed and fainter.
 */
const PALETTE = {
  dark: {
    land: "#202326", water: "#0b0c0e", waterLine: "#2a3641", green: "#212625", farmland: "#222427",
    road: "#2c3035", roadMajor: "#3a3f45", building: "#2a2d31", border: "#7b8189", borderState: "#4e545b", label: "#a3a7ad", labelHalo: "#0e0f10", rail: "#33373c", country: "#8d9298",
  },
  light: {
    land: "#ecedeb", water: "#c7d1d8", waterLine: "#a9b8c2", green: "#e1e5dc", farmland: "#e8e8e2",
    road: "#ffffff", roadMajor: "#fbfbf9", building: "#dcdcd8", border: "#6f757c", borderState: "#a3a8ad", label: "#4f5357", labelHalo: "#f5f5f3", rail: "#d2d3cf", country: "#5d6268",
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
        id: "border-state",
        type: "line",
        source: "omt",
        "source-layer": "boundary",
        minzoom: 3,
        filter: ["all", [">", ["get", "admin_level"], 2], ["<=", ["get", "admin_level"], 4], ["!=", ["get", "maritime"], 1]],
        paint: { "line-color": c.borderState, "line-width": ["interpolate", ["linear"], ["zoom"], 3, 0.4, 10, 0.9], "line-dasharray": [3, 2] },
      },
      {
        id: "border",
        type: "line",
        source: "omt",
        "source-layer": "boundary",
        filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1]],
        paint: { "line-color": c.border, "line-width": ["interpolate", ["linear"], ["zoom"], 1, 0.5, 5, 0.9, 10, 1.4] },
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
        id: "countries",
        type: "symbol",
        source: "omt",
        "source-layer": "place",
        filter: ["==", ["get", "class"], "country"],
        minzoom: 2,
        maxzoom: 7,
        layout: {
          "text-field": name as never,
          "text-font": ["Noto Sans Regular"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 2, 10, 6, 13],
          "text-transform": "uppercase",
          "text-letter-spacing": 0.18,
          "text-max-width": 7,
        },
        paint: { "text-color": c.country, "text-halo-color": c.labelHalo, "text-halo-width": 1.2 },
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
