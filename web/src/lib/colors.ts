import type { WellStatus } from "./types";

/**
 * Status colours as hex for MapLibre and SVG, which cannot read CSS variables.
 * Keep in step with the --st-* tokens in app/globals.css.
 */
export const STATUS_HEX: Record<"dark" | "light", Record<WellStatus, string>> = {
  dark: {
    candidate: "#e8a44a",
    confirmed: "#e8775a",
    monitored: "#5cc3d6",
    plugged: "#93c99e",
    verified: "#3db57a",
    dismissed: "#6b7280",
    registered: "#7b8592",
  },
  light: {
    candidate: "#c47b12",
    confirmed: "#d0573a",
    monitored: "#1a8ca3",
    plugged: "#5e9e6a",
    verified: "#22864e",
    dismissed: "#8a9099",
    registered: "#8e97a2",
  },
};

export const INK = {
  dark: { bg: "#0e1115", panel: "#14181d", line: "#232931", lineStrong: "#323943", text: "#ece6db", dim: "#aca69c", faint: "#8b867e", danger: "#f0574b", amber: "#e8a44a", info: "#7aa7e0" },
  light: { bg: "#f4f1eb", panel: "#fdfcfa", line: "#e2ddd3", lineStrong: "#cdc6ba", text: "#15181d", dim: "#4a4e56", faint: "#62666e", danger: "#cc3527", amber: "#a55f17", info: "#2f69b3" },
};
