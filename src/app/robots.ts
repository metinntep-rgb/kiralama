import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/panel", "/panel/*", "/api/admin", "/api/admin/*"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
