import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bless",
    short_name: "Bless",
    description: "Your personal offline study companion.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#FFFAF8",
    theme_color: "#ECAEC7",
    categories: ["education", "productivity"],
    icons: [
      {
        src: "/brand/bless-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/brand/bless-logo-square.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
