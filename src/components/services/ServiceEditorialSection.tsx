import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface ServicePhoto {
  src: string;
  alt: string;
  /** Set when the photo is a client project rather than the service's own picture. */
  project?: { title: string; slug: string };
}

/** Half photograph, half words, edge to edge. Light and dark alternate down the page. */
export function ServiceEditorialSection({
  slug,
  eyebrow,
  headline,
  description,
  capabilities,
  ctaLabel,
  ctaHref,
  startingPrice,
  photo,
  light = false,
}: {
  slug: string;
  eyebrow: string;
  headline: string;
  description: string;
  capabilities: string[];
  ctaLabel: string;
  ctaHref: string;
  startingPrice: string | null;
  photo: ServicePhoto | null;
  light?: boolean;
}) {
  return (
    <article id={slug} className={cn("grid scroll-mt-20", photo && "lg:grid-cols-2", light ? "bg-cream text-ink" : "bg-ink text-cream")}>
      {photo && (
        <div className={cn("relative aspect-[4/5] lg:aspect-auto lg:min-h-[100svh]", light && "lg:order-2")}>
          <Image src={photo.src} alt={photo.alt} fill loading="lazy" className="object-cover object-[50%_25%]" sizes="(max-width: 1024px) 100vw, 50vw" />
          {photo.project && (
            <Link href={`/portfolio/${photo.project.slug}`} className="absolute left-0 top-0 inline-flex min-h-11 items-center bg-ink px-5 text-sm text-cream hover:text-accent">
              {photo.project.title}
            </Link>
          )}
        </div>
      )}
      <div className="gutter flex flex-col justify-center py-16 md:py-24">
        <p className={light ? "text-ink/70" : "text-fog"}>{eyebrow}</p>
        <h2 className="display-lg mt-4">{headline}</h2>
        <p className={cn("mt-7 max-w-xl text-lg leading-relaxed", light ? "text-ink/75" : "text-fog")}>{description}</p>
        <ul className={cn("mt-9 grid max-w-2xl gap-x-8 border-t sm:grid-cols-2", light ? "border-ink" : "border-stone")}>
          {capabilities.map((item) => (
            <li key={item} className={cn("border-b py-3", light ? "border-ink/20" : "border-stone")}>{item}</li>
          ))}
        </ul>
        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5">
          <Link
            href={ctaHref}
            className={cn("inline-flex min-h-14 items-center px-9", light ? "bg-ink text-cream hover:bg-accent hover:text-ink" : "bg-cream text-ink hover:bg-accent")}
          >
            {ctaLabel}
          </Link>
          {startingPrice && <p className="font-display text-3xl">{startingPrice}</p>}
        </div>
      </div>
    </article>
  );
}
