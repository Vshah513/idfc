import type { MetadataRoute } from "next";
import { site } from "@/content/site";

/** Vercel previews stay out of search results; only the live site is indexed. */
export default function robots(): MetadataRoute.Robots {
  const preview = process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production";
  return preview ? { rules: { userAgent: "*", disallow: "/" } } : { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: `${site.url}/sitemap.xml` };
}
