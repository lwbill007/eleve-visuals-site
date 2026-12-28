/**
 * Enterprise SEO structured data builders for ÉLEVÉ Visuals.
 * Never invents reviews or ratings — only emits what's measured/configured.
 */

import type { Production } from "@/lib/productions";
import type {
  FaqItem,
  PortfolioItemDTO,
  SessionVolumeDTO,
  SiteConfig,
  TestimonialDTO,
} from "@/lib/types";

function absoluteUrl(base: string, pathOrUrl: string | null | undefined): string | undefined {
  if (!pathOrUrl) return undefined;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const root = base.replace(/\/$/, "");
  return `${root}${pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`}`;
}

export function canonicalUrl(path = ""): string {
  const base =
    process.env.CANONICAL_SITE_URL?.replace(/\/$/, "") ||
    "https://www.eleve-visuals.com";
  return `${base}${path}`;
}

export function buildOrganizationSchema(site: SiteConfig) {
  const url = canonicalUrl();

  return {
    "@context": "https://schema.org",
    "@type": "PhotographyBusiness",
    "@id": `${url}/#organization`,
    name: site.name,
    url,
    description: site.description || site.seoDescription,
    email: site.email || undefined,
    telephone: site.phone || undefined,
    image: absoluteUrl(url, site.ogImage),
    logo: `${url}/icon.svg`,
    sameAs: [site.instagramUrl, site.tiktokUrl].filter(Boolean),
    areaServed: site.serviceArea || site.location || undefined,
    founder: site.creator
      ? {
          "@type": "Person",
          name: site.creator,
        }
      : undefined,
  };
}

export function buildWebsiteSchema(site: SiteConfig) {
  const url = canonicalUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${url}/#website`,
    name: site.name,
    url,
    publisher: { "@id": `${url}/#organization` },
  };
}

export function buildBreadcrumbSchema(
  site: SiteConfig,
  crumbs: { name: string; path: string }[]
) {
  const url = canonicalUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: `${url}${c.path === "/" ? "" : c.path}`,
    })),
  };
}

export function buildFaqSchema(faqs: FaqItem[]) {
  if (!faqs.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer,
      },
    })),
  };
}

export function buildReviewSchemas(site: SiteConfig, testimonials: TestimonialDTO[]) {
  if (!testimonials.length) return null;
  const url = canonicalUrl();
  return testimonials.slice(0, 8).map((t) => ({
    "@context": "https://schema.org",
    "@type": "Review",
    itemReviewed: {
      "@type": "PhotographyBusiness",
      name: site.name,
      "@id": `${url}/#organization`,
    },
    reviewBody: t.quote,
    author: {
      "@type": "Person",
      name: t.name,
    },
  }));
}

export function buildCreativeWorkSchema(site: SiteConfig, project: PortfolioItemDTO) {
  const url = canonicalUrl();
  const pageUrl = `${url}/portfolio/${project.slug}`;
  const images = [project.heroImage || project.image, ...(project.gallery || [])]
    .filter(Boolean)
    .slice(0, 12)
    .map((src) => absoluteUrl(url, src));

  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    "@id": pageUrl,
    name: project.title,
    description: project.seoDescription || project.subtitle || project.description?.slice(0, 300),
    url: pageUrl,
    image: images,
    creator: {
      "@type": "Organization",
      "@id": `${url}/#organization`,
      name: site.name,
    },
    ...(project.client ? { about: project.client } : {}),
  };
}

export function buildImageObjectSchemas(site: SiteConfig, project: PortfolioItemDTO) {
  const url = canonicalUrl();
  const sources = [project.heroImage || project.image, ...(project.gallery || [])].filter(
    Boolean
  ) as string[];
  return sources.slice(0, 8).map((src, i) => ({
    "@context": "https://schema.org",
    "@type": "ImageObject",
    contentUrl: absoluteUrl(url, src),
    name: `${project.title} — image ${i + 1}`,
    description: project.imageAlt || project.title,
    creator: { "@type": "Organization", name: site.name },
  }));
}

const PRODUCTION_SCHEMA_TYPE: Partial<Record<Production["category"], string>> = {
  "Short film": "Movie",
  "Feature film": "Movie",
  Documentary: "Movie",
  "Fashion film": "Movie",
  "Web series": "CreativeWorkSeries",
};

/** Only fields that were filled in are emitted. */
export function buildProductionSchema(site: SiteConfig, p: Production) {
  const url = canonicalUrl();
  const pageUrl = canonicalUrl(`/originals/${p.slug}`);
  const directors = p.credits.filter((c) => /^director$/i.test(c.role));
  const type = PRODUCTION_SCHEMA_TYPE[p.category] ?? "CreativeWork";
  return {
    "@context": "https://schema.org",
    "@type": type,
    "@id": pageUrl,
    url: pageUrl,
    name: p.title,
    description: p.logline || p.synopsis.slice(0, 300) || undefined,
    image: absoluteUrl(url, p.poster || p.banner),
    genre: p.genre || p.category,
    creativeWorkStatus: p.status,
    ...(type === "Movie" && directors.length ? { director: directors.map((d) => ({ "@type": "Person", name: d.name })) } : {}),
    ...(type === "Movie" && p.cast.length ? { actor: p.cast.map((c) => ({ "@type": "Person", name: c.name })) } : {}),
    creator: { "@type": "Organization", "@id": `${url}/#organization`, name: site.name },
  };
}

export function buildSessionVolumeSchema(site: SiteConfig, volume: SessionVolumeDTO) {
  const url = canonicalUrl();
  const pageUrl = `${url}/originals/${volume.slug}`;
  const image =
    absoluteUrl(url, volume.posterImage) ||
    absoluteUrl(url, volume.bannerImage) ||
    undefined;

  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    "@id": pageUrl,
    name: volume.title,
    alternateName: `ÉLEVÉ Sessions Vol. ${volume.volumeNumber}`,
    description:
      volume.seoDescription || volume.subtitle || volume.synopsis?.slice(0, 300) || volume.theme,
    url: pageUrl,
    image,
    genre: volume.genre || volume.category || undefined,
    creator: {
      "@type": "Organization",
      "@id": `${url}/#organization`,
      name: site.name,
    },
  };
}

/** Resolve related service labels to deep-linkable service section anchors. */
export function relatedServiceHref(label: string): string {
  const slug = label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (!slug) return "/services";
  // Known CMS service section slugs
  const known = ["photography", "videography", "creative-direction", "branding"];
  const match = known.find((k) => slug.includes(k) || k.includes(slug));
  return match ? `/services#${match}` : "/services";
}
