import type { MetadataRoute } from "next";
import { site } from "@/content/site";

export default function manifest(): MetadataRoute.Manifest {
  return { name: site.name, short_name: site.short, start_url: "/", display: "browser", background_color: "#ffffff", theme_color: "#0b1f44", icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }] };
}
