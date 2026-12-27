import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "XYN (Extended Synaptic)",
    short_name: "XYN",
    start_url: "/",
    display: "browser",
    // `background` in DESIGN.md. A manifest cannot read CSS variables.
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
  };
}
