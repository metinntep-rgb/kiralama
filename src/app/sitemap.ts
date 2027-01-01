import type { MetadataRoute } from "next";
import { getPublicStore } from "@/lib/db";
import { getSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const store = await getPublicStore();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    {
      url: `${siteUrl}/arac-filosu`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${siteUrl}/gaziantep-havalimani-arac-kiralama`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${siteUrl}/transfer`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/rota-ve-maliyet-hesaplayici`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/yapay-zeka-icin-ozturk`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/kampanyalar`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/blog`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/hakkimizda`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${siteUrl}/iletisim`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];

  const vehicleRoutes: MetadataRoute.Sitemap = store.vehicles
    .filter((v) => v.isAvailable)
    .map((v) => ({
      url: `${siteUrl}/arac/${v.slug}`,
      lastModified: v.updatedAt ? new Date(v.updatedAt) : now,
      changeFrequency: "weekly",
      priority: 0.85,
    }));

  const postRoutes: MetadataRoute.Sitemap = store.posts
    .filter((p) => p.isPublished)
    .map((p) => ({
      url: `${siteUrl}/blog/${p.slug}`,
      lastModified: p.publishedAt ? new Date(p.publishedAt) : now,
      changeFrequency: "monthly",
      priority: 0.75,
    }));

  const legalRoutes: MetadataRoute.Sitemap = Object.values(store.legalPages).map(
    (lp) => ({
      url: `${siteUrl}/${lp.slug}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    })
  );

  return [...staticRoutes, ...vehicleRoutes, ...postRoutes, ...legalRoutes];
}
