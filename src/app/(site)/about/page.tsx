import type { Metadata } from "next";
import Image from "next/image";
import { PageHero, CTABanner } from "@/components/ui/Section";
import { JsonLd } from "@/components/seo/JsonLd";
import { getAboutContent, getPageCopy, getSiteConfig } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo/page-metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/structured-data";

export async function generateMetadata(): Promise<Metadata> {
  const about = await getAboutContent();
  return buildPageMetadata({
    title: "About",
    description:
      about.intro?.slice(0, 160) ||
      "Meet Bill — the visual director behind ÉLEVÉ Visuals. Photography, film, and creative direction in Sacramento and the Bay Area.",
    path: "/about",
    image: about.image,
  });
}

export default async function AboutPage() {
  const [aboutContent, pageCopy, site] = await Promise.all([
    getAboutContent(),
    getPageCopy(),
    getSiteConfig(),
  ]);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema(site, [
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ])}
      />
      <PageHero headline={aboutContent.headline} subheadline={aboutContent.intro} compact />

      <section className="grid lg:grid-cols-2">
        <div className="relative aspect-square bg-charcoal lg:sticky lg:top-0 lg:aspect-auto lg:h-[100svh]">
          {aboutContent.image && (
            <Image src={aboutContent.image} alt={aboutContent.imageAlt || aboutContent.headline} fill priority className="object-cover" sizes="(max-width: 1024px) 100vw, 50vw" />
          )}
        </div>
        <div className="gutter flex flex-col justify-center gap-8 bg-cream py-16 text-ink md:py-28 lg:px-16">
          {aboutContent.story.map((p, i) => (
            <p key={i} className="max-w-2xl font-display text-[clamp(1.7rem,2.5vw,3rem)] leading-[1.22]">{p}</p>
          ))}
        </div>
      </section>

      <section className="section-padding bg-ink">
        <div className="container-wide">
          <h2 className="display-lg">{aboutContent.philosophy.headline}</h2>
          <dl className="mt-14 border-t border-cream/50">
            {aboutContent.philosophy.pillars.map((pillar) => (
              <div key={pillar.title} className="grid gap-3 border-b border-stone py-8 md:grid-cols-12 md:items-baseline">
                <dt className="font-display text-[clamp(3rem,7.5vw,8.5rem)] leading-[0.9] tracking-[-0.04em] md:col-span-7">{pillar.title}</dt>
                <dd className="max-w-lg text-lg leading-relaxed text-fog md:col-span-5">{pillar.description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="section-padding bg-cream text-ink">
        <div className="container-wide grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="display-lg">{aboutContent.process.headline}</h2>
            <ol className="mt-10 border-t border-ink">
              {aboutContent.process.steps.map((step) => (
                <li key={step.step} className="grid gap-2 border-b border-ink/25 py-6 md:grid-cols-[2fr_3fr] md:gap-8">
                  <h3 className="font-display text-3xl">{step.title}</h3>
                  <p className="leading-relaxed text-ink/75">{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
          <div className="lg:col-span-4 lg:col-start-9">
            <h2 className="font-display text-3xl md:text-4xl">{aboutContent.trust.headline}</h2>
            <ul className="mt-6 border-t border-ink">
              {aboutContent.trust.points.map((point) => (
                <li key={point} className="border-b border-ink/25 py-4 leading-relaxed">{point}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <CTABanner
        headline={pageCopy.aboutCta.headline}
        primaryLabel={pageCopy.aboutCta.primaryLabel}
        primaryHref={pageCopy.aboutCta.primaryHref}
        secondaryLabel={pageCopy.aboutCta.secondaryLabel}
        secondaryHref={pageCopy.aboutCta.secondaryHref}
        analyticsLabel="about_cta"
      />
    </>
  );
}
