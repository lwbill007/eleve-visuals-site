import { VolumeCommercialPaths } from "@/components/sessions/VolumeCommercialPaths";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSessionVolumeBySlug, getAllSessionVolumes } from "@/lib/session-volumes";
import { getSessionsApplicationContent, getSiteConfig } from "@/lib/content";
import {
  validateSessionApplicationGate,
  countAcceptedApplications,
} from "@/lib/session-application-server";
import { getCastForVolume, getCastAppearances } from "@/lib/cast-server";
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
import type { SessionVolumeDTO } from "@/lib/types";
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
  const [volume, applicationContent, site] = await Promise.all([
    getSessionVolumeBySlug(slug),
    getSessionsApplicationContent(),
    getSiteConfig(),
  ]);

  if (!volume) notFound();

  const [cast, allVolumes, acceptedCount] = await Promise.all([
    getCastForVolume(volume.id),
    getAllSessionVolumes(),
    countAcceptedApplications(volume.id),
  ]);

  const appearances = await getCastAppearances(
    cast.map((m) => m.slug),
    volume.id
  );

  const others = allVolumes.filter((v) => v.id !== volume.id);
  const comingSoon = others.filter((v) => v.status === "coming_soon").slice(0, 8);
  const recommendedPool = others.filter((v) => v.status !== "coming_soon");
  const matches = recommendedPool.filter(
    (v) => v.category === volume.category || (volume.genre && v.genre === volume.genre)
  );
  const seen = new Set<string>();
  const recommended: SessionVolumeDTO[] = [...matches, ...recommendedPool]
    .filter((v) => (seen.has(v.id) ? false : (seen.add(v.id), true)))
    .slice(0, 10);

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
        applicationContent={applicationContent}
        canApply={applyGate.ok}
        cast={cast}
        appearances={appearances}
        acceptedCount={acceptedCount}
        recommended={recommended}
        comingSoon={comingSoon}
      />
      {volume.status !== "completed" && volume.status !== "archived" ? (
        <VolumeCommercialPaths slug={volume.slug} volumeLabel={`Vol. ${volume.volumeNumber} — ${volume.title}`} tiersEnabled={volume.applicationSettings.tiersEnabled} />
      ) : null}
    </>
  );
}
