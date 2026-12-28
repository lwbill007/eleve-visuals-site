import { VolumeCommercialPaths } from "@/components/sessions/VolumeCommercialPaths";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSessionVolumeBySlug, getAllSessionVolumes } from "@/lib/session-volumes";
import { getSiteConfig } from "@/lib/content";
import { validateSessionApplicationGate } from "@/lib/session-application-server";
import { getCastForVolume } from "@/lib/cast-server";
import { SessionDetailView } from "@/components/sessions/SessionDetailView";
import { ProductionDetail } from "@/components/originals/ProductionDetail";
import { getLibrary, getPublishedProduction } from "@/lib/productions-server";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPageMetadata } from "@/lib/seo/page-metadata";
import {
  buildBreadcrumbSchema,
  buildProductionSchema,
  canonicalUrl,
  buildSessionVolumeSchema,
} from "@/lib/seo/structured-data";
import { resolveSessionPosterImage } from "@/lib/session-volume";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const production = await getPublishedProduction(slug);
  if (production) {
    return buildPageMetadata({
      title: `${production.title}, ÉLEVÉ Originals`,
      description: production.logline || production.synopsis.slice(0, 160) || `${production.title}, a production by ÉLEVÉ Originals.`,
      path: `/originals/${production.slug}`,
      image: production.banner || production.poster,
    });
  }
  const volume = await getSessionVolumeBySlug(slug);
  if (!volume) return { title: "Production Not Found" };

  const title =
    volume.seoTitle || `${volume.title} — ÉLEVÉ Sessions Vol. ${volume.volumeNumber}`;
  const description =
    volume.seoDescription || volume.subtitle || volume.synopsis.slice(0, 160);
  const image = resolveSessionPosterImage(volume);

  return buildPageMetadata({
    title,
    description,
    path: `/originals/${volume.slug}`,
    image,
    absoluteTitle: Boolean(volume.seoTitle),
  });
}

/** An Originals production, or a volume of the ÉLEVÉ Sessions series. */
export default async function OriginalsProductionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const production = await getPublishedProduction(slug);
  if (production) {
    const [library, siteConfig] = await Promise.all([getLibrary(), getSiteConfig()]);
    const path = `/originals/${production.slug}`;
    const chosen = library.filter((i) => production.related.includes(i.slug));
    const related = (chosen.length ? chosen : library.filter((i) => i.category === production.category)).filter((i) => i.slug !== slug).slice(0, 3);
    return (
      <>
        <JsonLd
          data={[
            buildBreadcrumbSchema(siteConfig, [
              { name: "Home", path: "/" },
              { name: "Originals", path: "/originals" },
              { name: production.title, path },
            ]),
            buildProductionSchema(siteConfig, production),
          ]}
        />
        <ProductionDetail production={production} related={related} url={canonicalUrl(path)} />
      </>
    );
  }
  const [volume, site] = await Promise.all([getSessionVolumeBySlug(slug), getSiteConfig()]);

  if (!volume) notFound();

  const [cast, allVolumes] = await Promise.all([getCastForVolume(volume.id), getAllSessionVolumes()]);
  const others = allVolumes
    .filter((v) => v.id !== volume.id)
    .sort((a, b) => b.volumeNumber - a.volumeNumber)
    .slice(0, 3);

  const applyGate = await validateSessionApplicationGate({
    id: volume.id,
    status: volume.status,
    published: volume.published,
    showApplyButton: volume.showApplyButton,
    applicationDeadline: volume.applicationDeadline ? new Date(volume.applicationDeadline) : null,
    applicationSettings: JSON.stringify(volume.applicationSettings),
  });

  const schemas = [
    buildBreadcrumbSchema(site, [
      { name: "Home", path: "/" },
      { name: "Originals", path: "/originals" },
      { name: "ÉLEVÉ Sessions", path: "/originals/sessions" },
      { name: volume.title, path: `/originals/${volume.slug}` },
    ]),
    buildSessionVolumeSchema(site, volume),
  ];

  return (
    <>
      <JsonLd data={schemas} />
      <SessionDetailView
        volume={volume}
        canApply={applyGate.ok}
        cast={cast}
        others={others}
        url={canonicalUrl(`/originals/${volume.slug}`)}
      />
      {volume.status !== "completed" && volume.status !== "archived" ? (
        <VolumeCommercialPaths slug={volume.slug} tiersEnabled={volume.applicationSettings.tiersEnabled} />
      ) : null}
    </>
  );
}
