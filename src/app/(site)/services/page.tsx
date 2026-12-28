import type { Metadata } from "next";
import {
  getPortfolioItems,
  getServices,
  getServicesPageContent,
  getSiteConfig,
} from "@/lib/content";
import { ServicesHero } from "@/components/services/ServicesHero";
import { ServiceEditorialSection, type ServicePhoto } from "@/components/services/ServiceEditorialSection";
import { ServicesProcess } from "@/components/services/ServicesProcess";
import { ServicesFeaturedWork } from "@/components/services/ServicesFeaturedWork";
import { ServicesWhyEleve } from "@/components/services/ServicesWhyEleve";
import { FAQ } from "@/components/sections/FAQ";
import { CTABanner } from "@/components/ui/Section";
import { resolvePortfolioCoverImage } from "@/lib/portfolio-utils";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  mergeServiceSection,
  pickPortfolioPreview,
} from "@/lib/services-page";
import { buildPageMetadata } from "@/lib/seo/page-metadata";
import { buildBreadcrumbSchema, buildFaqSchema } from "@/lib/seo/structured-data";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const page = await getServicesPageContent();
  return buildPageMetadata({
    title: page.hero?.headline || "Services",
    description:
      page.hero?.subheadline ||
      "Premium photography, video production, and creative direction for brands, artists, athletes, and campaigns by ÉLEVÉ Visuals.",
    path: "/services",
    image: page.hero?.image,
  });
}

export default async function ServicesPage() {
  const [pageContent, services, portfolioItems, site] = await Promise.all([
    getServicesPageContent(),
    getServices(),
    getPortfolioItems(),
    getSiteConfig(),
  ]);

  const cmsBySlug = Object.fromEntries(services.map((s) => [s.slug, s]));
  const sections = pageContent.sections.map((section) => mergeServiceSection(section, cmsBySlug[section.slug]));

  // A service without its own picture shows a client project instead, never the same one twice.
  const used = new Set(sections.map((s) => s.image).filter(Boolean));
  const photos = sections.map((section): ServicePhoto | null => {
    if (section.image) return { src: section.image, alt: section.imageAlt };
    const preferred = pickPortfolioPreview(portfolioItems, section.slug);
    const pick = [preferred, ...portfolioItems].find((item) => {
      const cover = item && resolvePortfolioCoverImage(item.image, item.gallery);
      return cover && !used.has(cover);
    });
    if (!pick) return null;
    const src = resolvePortfolioCoverImage(pick.image, pick.gallery)!;
    used.add(src);
    return { src, alt: pick.imageAlt || pick.title, project: { title: pick.title, slug: pick.slug } };
  });

  const schemas = [
    buildBreadcrumbSchema(site, [
      { name: "Home", path: "/" },
      { name: "Services", path: "/services" },
    ]),
    buildFaqSchema(pageContent.faq.items),
  ].filter(Boolean) as Record<string, unknown>[];

  return (
    <>
      <JsonLd data={schemas} />
      <ServicesHero
        headline={pageContent.hero.headline}
        subheadline={pageContent.hero.subheadline}
        videoUrl={pageContent.hero.videoUrl}
        index={sections.map(({ slug, eyebrow, startingPrice }) => ({ slug, name: eyebrow, price: startingPrice }))}
      />

      {sections.map((section, index) => (
        <ServiceEditorialSection key={section.slug} {...section} photo={photos[index]} light={index % 2 === 0} />
      ))}

      <ServicesProcess
        headline={pageContent.process.headline}
        subheadline={pageContent.process.subheadline}
        steps={pageContent.process.steps.slice(0, 3)}
        moreHref="/experience"
        moreLabel="See the full experience"
      />

      <ServicesFeaturedWork
        headline={pageContent.featuredWork.headline}
        subheadline={pageContent.featuredWork.subheadline}
        items={portfolioItems}
      />

      <ServicesWhyEleve headline={pageContent.whyEleve.headline} items={pageContent.whyEleve.items} />

      <FAQ items={pageContent.faq.items} headline={pageContent.faq.headline} />

      <CTABanner
        headline={pageContent.finalCta.headline}
        subheadline={pageContent.finalCta.subheadline}
        primaryLabel={pageContent.finalCta.primaryLabel}
        primaryHref={pageContent.finalCta.primaryHref}
        analyticsLabel="services_cta"
      />
    </>
  );
}
