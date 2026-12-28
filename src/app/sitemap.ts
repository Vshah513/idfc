import type { MetadataRoute } from "next";
import { nav, site } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [...nav.map((n) => n.href), "/privacy", "/terms"].map((href) => ({ url: `${site.url}${href === "/" ? "" : href}` }));
}
