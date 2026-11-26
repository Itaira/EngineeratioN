import type { MetadataRoute } from "next";

/** Served at /manifest.webmanifest (open in the proxy: the phone fetches it without a session). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Engineeration",
    short_name: "Engineeration",
    description: "A fresh daily drop of electrical engineering, the wider world, tech news and founder thinking.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0B0F1A",
    theme_color: "#0B0F1A",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
