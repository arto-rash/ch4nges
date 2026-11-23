import type { MetadataRoute } from "next";

/** Installable on a phone: the field app works from the home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CH4NGES",
    short_name: "CH4NGES",
    description: "Find forgotten oil and gas wells, prove which ones leak, seal them.",
    start_url: "/map",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0e0f10",
    theme_color: "#0e0f10",
    categories: ["productivity", "utilities"],
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
