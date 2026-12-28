import Image from "next/image";
import Link from "next/link";
import type { PortfolioItemDTO } from "@/lib/types";
import { resolvePortfolioCoverImage, resolvePortfolioHeroImage } from "@/lib/portfolio-utils";
import { GalleryMasonry } from "@/components/gallery/GalleryMasonry";
import { PortfolioVideoEmbed } from "./PortfolioVideoEmbed";
import { PortfolioBookCta } from "./PortfolioBookCta";
import { relatedServiceHref } from "@/lib/seo/structured-data";

export function PortfolioDetailView({
  project,
  next,
  responseTime = "1–2 business days",
}: {
  project: PortfolioItemDTO;
  next: PortfolioItemDTO | null;
  responseTime?: string;
}) {
  const hero = resolvePortfolioHeroImage(project);
  const nextCover = next ? resolvePortfolioCoverImage(next.image, next.gallery) : null;
  const gallery = project.gallery.filter((src) => src !== hero);
  const reply = responseTime.trim() || "1–2 business days";

  return (
    <>
      <section className="gutter pb-20 pt-28 md:pt-32">
        <div className="container-wide grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            {hero ? (
              <Image
                src={hero}
                alt={project.heroImageAlt || project.imageAlt || project.title}
                width={1600}
                height={2000}
                priority
                className="h-auto w-full"
                sizes="(max-width: 1024px) 100vw, 58vw"
              />
            ) : (
              <div className="aspect-[4/5] bg-charcoal" />
            )}
          </div>
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-32">
              <Link href="/portfolio" className="inline-flex min-h-11 items-center text-fog underline decoration-stone underline-offset-8 hover:text-cream">
                All work
              </Link>
              <h1 className="display-lg mt-6">{project.title}</h1>
              {project.subtitle && <p className="mt-5 font-display text-2xl text-cream-dim md:text-3xl">{project.subtitle}</p>}
              <p className="mt-5 text-fog">{[project.category, project.client, project.year].filter(Boolean).join(", ")}</p>
              {project.description.trim() && project.description.trim() !== project.title && (
                <div className="mt-8 space-y-5">
                  {project.description.split("\n").filter(Boolean).map((p, i) => (
                    <p key={i} className="text-lg leading-relaxed text-cream-dim">{p}</p>
                  ))}
                </div>
              )}
              {project.deliverables.length > 0 && (
                <>
                  <h2 className="mt-10 border-t border-stone pt-5 font-display text-2xl">Delivered</h2>
                  <ul className="mt-3 space-y-1 text-fog">
                    {project.deliverables.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </>
              )}
              {project.relatedServices.length > 0 && (
                <>
                  <h2 className="mt-10 border-t border-stone pt-5 font-display text-2xl">Services</h2>
                  <ul className="mt-2">
                    {project.relatedServices.map((service) => (
                      <li key={service}>
                        <Link href={relatedServiceHref(service)} className="inline-flex min-h-11 items-center underline decoration-accent underline-offset-8 hover:text-accent">{service}</Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {project.creativeProcess && (
        <section className="section-padding border-b border-stone/30 bg-ink-soft">
          <div className="container-wide max-w-3xl">
            <h2 className="mb-6 font-display text-4xl">Creative Process</h2>
            <div className="space-y-5">
              {project.creativeProcess.split("\n").filter(Boolean).map((p, i) => (
                <p key={i} className="body-lg text-fog">
                  {p}
                </p>
              ))}
            </div>
          </div>
        </section>
      )}

      {gallery.length > 0 && (
        <GalleryMasonry
          items={gallery.map((src, i) => ({
            type: "image" as const,
            src,
            alt: `${project.title} — ${i + 1}`,
          }))}
          label="Gallery"
          columns="narrow"
        />
      )}

      {project.videos.length > 0 && (
        <section className="section-padding border-b border-stone/30">
          <div className="container-wide max-w-4xl space-y-6">
            <h2 className="font-display text-4xl">Film</h2>
            {project.videos.map((url) => (
              <PortfolioVideoEmbed key={url} url={url} />
            ))}
          </div>
        </section>
      )}

      {project.btsGallery.length > 0 && (
        <GalleryMasonry
          items={project.btsGallery.map((src, i) => ({
            type: "image" as const,
            src,
            alt: `${project.title} — behind the scenes ${i + 1}`,
          }))}
          label="Behind the Scenes"
          tone="soft"
          columns="standard"
        />
      )}

      {project.credits.length > 0 && (
        <section className="section-padding border-b border-stone/30">
          <div className="container-wide max-w-2xl">
            <h2 className="mb-6 font-display text-4xl">Credits</h2>
            <dl className="space-y-3">
              {project.credits.map((credit) => (
                <div key={`${credit.role}-${credit.name}`} className="flex justify-between gap-4 border-b border-stone/20 pb-3">
                  <dt className="text-xs tracking-wide text-muted uppercase">{credit.role}</dt>
                  <dd className="text-sm text-cream">{credit.name}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}

      {next && (
        <Link href={`/portfolio/${next.slug}`} className="group block bg-cream text-ink">
          <span className="gutter container-wide grid items-center gap-8 py-12 md:grid-cols-12 md:py-20">
            <span className="md:col-span-8">
              <span className="block text-ink/65">Next project</span>
              <span className="display-xl mt-4 block group-hover:text-accent-dim">{next.title}</span>
            </span>
            {nextCover && (
              <span className="md:col-span-3 md:col-start-10">
                <Image src={nextCover} alt="" width={800} height={1000} loading="lazy" sizes="(max-width: 768px) 100vw, 25vw" className="h-auto w-full" />
              </span>
            )}
          </span>
        </Link>
      )}

      <section className="section-padding bg-accent text-ink">
        <div className="container-wide grid items-end gap-8 lg:grid-cols-12">
          <h2 className="display-lg lg:col-span-7">Want work in this register?</h2>
          <div className="lg:col-span-5">
            <p className="max-w-lg text-lg leading-relaxed">
              Share your vision — we&apos;ll confirm creative direction, investment, and timing in a personal reply{" "}
              within {reply.replace(/^within\s+/i, "")}.
            </p>
            <div className="mt-8">
              <PortfolioBookCta slug={project.slug} />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
