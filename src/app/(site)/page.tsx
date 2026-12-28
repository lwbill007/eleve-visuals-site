import { Fragment } from "react";
import type { Metadata } from "next";
import {
  getAboutContent,
  getBrandStory,
  getFeaturedPortfolio,
  getFeaturedTestimonials,
  getHeroContent,
  getHomepageContent,
  getPortfolioItemById,
  getServices,
  getSiteConfig,
} from "@/lib/content";
import { getFeaturedSessionVolume, getSessionVolumeById } from "@/lib/session-volumes";
import { HomeAnnouncementBanner } from "@/components/home/HomeAnnouncementBanner";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeFilmStrip, type StripFrame } from "@/components/home/HomeFilmStrip";
import { HomeTrustBar } from "@/components/home/HomeTrustBar";
import { HomeStats } from "@/components/home/HomeStats";
import { HomeFeaturedWork } from "@/components/home/HomeFeaturedWork";
import { HomeServicesPreview } from "@/components/home/HomeServicesPreview";
import { HomeSessionsPreview } from "@/components/home/HomeSessionsPreview";
import { HomeFounderIntro } from "@/components/home/HomeFounderIntro";
import { HomeWhyEleve } from "@/components/home/HomeWhyEleve";
import { HomeProcessTimeline } from "@/components/home/HomeProcessTimeline";
import { HomeTestimonials } from "@/components/home/HomeTestimonials";
import { HomeOriginals } from "@/components/home/HomeOriginals";
import { HomeNetwork } from "@/components/home/HomeNetwork";
import { getLibrary, getOpenCalls } from "@/lib/productions-server";
import { HomeFinalCta } from "@/components/home/HomeFinalCta";
import { resolvePortfolioCoverImage } from "@/lib/portfolio-utils";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildReviewSchemas } from "@/lib/seo/structured-data";
import { siteResponseTime } from "@/lib/seo/page-metadata";
import { getPublicSeasonalState } from "@/lib/seasonal/server";
import { SeasonalHero } from "@/components/seasonal/SeasonalHero";
import { SeasonalExperience } from "@/components/seasonal/SeasonalExperience";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const [site, hero] = await Promise.all([getSiteConfig(), getHeroContent()]);
  const title = site.seoTitle || `${site.name} — Cinematic Visual Storytelling`;
  const description =
    site.seoDescription ||
    hero.subheadline ||
    site.description ||
    "Photography, motion, and creative direction for brands, athletes, and artists.";

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/" },
    openGraph: {
      title,
      description,
      type: "website",
      url: "/",
      ...(site.ogImage || hero.image
        ? { images: [{ url: site.ogImage || hero.image! }] }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(site.ogImage || hero.image
        ? { images: [site.ogImage || hero.image!] }
        : {}),
    },
  };
}

function orderedSections(sections: { id: string; enabled: boolean }[]) {
  return sections.filter((section) => section.enabled);
}

export default async function HomePage() {
  const [hero, homepage, featured, services, brandStory, testimonials, site, about, seasonal, library, openCalls] =
    await Promise.all([
      getHeroContent(),
      getHomepageContent(),
      getFeaturedPortfolio(),
      getServices(true),
      getBrandStory(),
      getFeaturedTestimonials(),
      getSiteConfig(),
      getAboutContent(),
      getPublicSeasonalState(),
      getLibrary().catch(() => []),
      getOpenCalls().catch(() => []),
    ]);
  // Seasonal overlay: null in Default ÉLEVÉ, so the original homepage renders unchanged.
  const campaign = seasonal.campaign;
  // With the campaign hero, the announcement renders inside the hero (clear of the
  // fixed header) and the default banner is hidden; otherwise use the banner slot.
  const banner = campaign?.sections.hero
    ? null
    : campaign?.announcement.enabled && campaign.announcement.text.trim()
      ? { enabled: true, text: campaign.announcement.text, href: campaign.announcement.href, image: null }
      : homepage.banner;

  let featuredWork = featured;
  if (homepage.featuredPortfolioItemId) {
    const pinned = await getPortfolioItemById(homepage.featuredPortfolioItemId);
    if (pinned) {
      featuredWork = [pinned, ...featured.filter((f) => f.id !== pinned.id)].slice(0, 8);
    }
  }

  let featuredSession = null;
  if (homepage.featuredSessionVolumeId) {
    featuredSession = await getSessionVolumeById(homepage.featuredSessionVolumeId);
  }
  if (!featuredSession) {
    featuredSession = await getFeaturedSessionVolume();
  }

  // The strip opens on the hero photo, then alternates client work with frames from productions.
  const work = featuredWork.flatMap((item): StripFrame[] => {
    const src = resolvePortfolioCoverImage(item.image, item.gallery);
    return src ? [{ src, alt: item.imageAlt || item.title, href: `/portfolio/${item.slug}` }] : [];
  });
  const stills = library.flatMap((item): StripFrame[] =>
    item.stills.slice(0, 4).map((src, i) => ({ src, alt: `${item.title}, frame ${i + 1}`, href: `/originals/${item.slug}` })),
  );
  const mixed: StripFrame[] = hero.image ? [{ src: hero.image, alt: hero.imageAlt || "ÉLEVÉ Visuals", href: "/portfolio" }] : [];
  for (let i = 0; i < Math.max(work.length, stills.length); i++) mixed.push(...[work[i], stills[i]].filter(Boolean));
  const frames = mixed.filter((f, i) => mixed.findIndex((o) => o.src === f.src) === i).slice(0, 10);

  const sectionMap: Record<string, React.ReactNode> = {
    stats: (
      <HomeStats
        key="stats"
        enabled={homepage.stats.enabled}
        items={homepage.stats.items}
      />
    ),
    "featured-work": (
      <HomeFeaturedWork
        key="featured-work"
        items={featuredWork}
      />
    ),
    services: (
      <HomeServicesPreview
        key="services"
        services={services}
      />
    ),
    sessions: featuredSession ? (
      <HomeSessionsPreview
        key="sessions"
        volume={featuredSession}
        copy={homepage.copy.sessions}
      />
    ) : null,
    originals: <HomeOriginals key="originals" items={library} />,
    network: <HomeNetwork key="network" openCalls={openCalls.length} />,
    founder: <HomeFounderIntro key="founder" about={about} />,
    "brand-story": (
      <HomeWhyEleve
        key="brand-story"
        brandStory={brandStory}
        copy={homepage.copy.whyEleve}
        pillars={homepage.whyPillars}
      />
    ),
    process: (
      <HomeProcessTimeline
        key="process"
        copy={homepage.copy.process}
        steps={homepage.processSteps.slice(0, 4)}
        moreHref="/experience"
        moreLabel="See the full experience →"
      />
    ),
    testimonials: (
      <HomeTestimonials
        key="testimonials"
        items={testimonials}
        copy={homepage.copy.testimonials}
      />
    ),
    cta: (
      <Fragment key="cta">
        <HomeTrustBar testimonials={testimonials} content={homepage.trustBar} responseTime={siteResponseTime(site)} />
        <HomeFinalCta copy={homepage.copy.cta} />
      </Fragment>
    ),
  };

  const reviews = buildReviewSchemas(site, testimonials);

  return (
    <>
      {reviews ? <JsonLd data={reviews} /> : null}
      <HomeAnnouncementBanner banner={banner} />
      {campaign?.sections.hero ? (
        <SeasonalHero campaign={campaign} placement="home" showAnnouncement />
      ) : (
        hero.videoUrl || frames.length < 4 ? (
          <HomeHero hero={hero} experimentId={homepage.experiment?.id} />
        ) : (
          <HomeFilmStrip hero={hero} frames={frames} experimentId={homepage.experiment?.id} />
        )
      )}
      {campaign?.sections.experience ? (
        <SeasonalExperience campaign={campaign} placement="home" />
      ) : null}
      {orderedSections(homepage.sections)
        .map((s) => sectionMap[s.id])
        .filter(Boolean)}
    </>
  );
}
