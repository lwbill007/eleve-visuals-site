import type { MetadataRoute } from "next";
import { isCastingOpen } from "@/lib/productions";
import { getPublishedProductions } from "@/lib/productions-server";
import { prisma } from "@/lib/db";
import { readPublishedConfig } from "@/lib/seasonal/server";
import { resolveSeasonal } from "@/lib/seasonal/resolve";
import { landingPath } from "@/lib/seasonal/links";

// Refresh hourly so seasonal landing pages enter and leave on schedule.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base =
    process.env.CANONICAL_SITE_URL?.replace(/\/$/, "") ??
    "https://www.eleve-visuals.com";

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/portfolio`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/services`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/originals`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/originals/sessions`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/casting`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/talent`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/talent/apply`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/muse`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/muse/apply`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/pricing`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/experience`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/contact`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/book`, changeFrequency: "monthly", priority: 0.95 },
    { url: `${base}/alumni`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/booking-terms`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.3 },
  ];

  const [portfolioResult, volumeResult, castResult] = await Promise.allSettled([
      prisma.portfolioItem.findMany({
        where: { published: true, archived: false },
        select: { slug: true, updatedAt: true },
      }),
      prisma.sessionVolume.findMany({
        where: { published: true, archived: false, status: { not: "draft" } },
        select: { slug: true, updatedAt: true },
      }),
      prisma.castMember.findMany({
        where: {
          enableProfile: true,
          slug: { not: "" },
          status: { in: ["confirmed", "alumni"] },
          volume: {
            published: true,
            archived: false,
            status: { not: "draft" },
          },
        },
        select: { slug: true, updatedAt: true },
      }),
  ]);

  const productions = await getPublishedProductions();
  const productionSlugs = new Set(productions.map((p) => p.slug));
  const portfolio = portfolioResult.status === "fulfilled" ? portfolioResult.value : [];
  const volumes = volumeResult.status === "fulfilled" ? volumeResult.value : [];
  const castRows = castResult.status === "fulfilled" ? castResult.value : [];
  for (const result of [portfolioResult, volumeResult, castResult]) {
    if (result.status === "rejected") {
      console.error("[sitemap] Dynamic source unavailable:", result.reason);
    }
  }
  const cast = new Map<string, Date>();
  for (const row of castRows) {
    const existing = cast.get(row.slug);
    if (!existing || row.updatedAt > existing) cast.set(row.slug, row.updatedAt);
  }

  // Active seasonal landing page only; it leaves the sitemap when the campaign ends.
  const seasonal = resolveSeasonal((await readPublishedConfig()).config).campaign;
  const seasonalRoutes: MetadataRoute.Sitemap =
    seasonal?.sections.landingPage
      ? [{ url: `${base}${landingPath(seasonal)}`, changeFrequency: "weekly", priority: 0.85 }]
      : [];

  return [
    ...staticRoutes,
    ...seasonalRoutes,
    ...portfolio.map((p) => ({
        url: `${base}/portfolio/${p.slug}`,
        lastModified: p.updatedAt,
        changeFrequency: "monthly" as const,
        priority: 0.8,
      })),
    ...productions.map((p) => ({
        url: `${base}/originals/${p.slug}`,
        changeFrequency: "weekly" as const,
        priority: 0.85,
      })),
    ...productions.filter((p) => isCastingOpen(p)).map((p) => ({
        url: `${base}/casting/${p.slug}`,
        changeFrequency: "daily" as const,
        priority: 0.7,
      })),
    ...volumes.filter((v) => !productionSlugs.has(v.slug)).map((v) => ({
        url: `${base}/originals/${v.slug}`,
        lastModified: v.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.85,
      })),
    ...[...cast.entries()].map(([slug, updatedAt]) => ({
        url: `${base}/talent/${slug}`,
        lastModified: updatedAt,
        changeFrequency: "monthly" as const,
        priority: 0.5,
      })),
  ];
}
