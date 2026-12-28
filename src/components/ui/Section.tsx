"use client";

import { cn } from "@/lib/utils";
import Link from "next/link";
import { MediaImage } from "./MediaImage";
import { trackEngagement } from "@/lib/analytics-client";

interface SectionHeaderProps {
  eyebrow?: string;
  headline: string;
  subheadline?: string;
  align?: "left" | "center";
  className?: string;
}

export function SectionHeader({
  eyebrow,
  headline,
  subheadline,
  align = "left",
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "mb-12 md:mb-16",
        align === "center" && "mx-auto max-w-2xl text-center",
        className
      )}
    >
      {eyebrow && (
        <>
          <p className="label-caps mb-4">{eyebrow}</p>
          <div className={cn("line-accent mb-6", align === "center" && "mx-auto")} />
        </>
      )}
      <h2 className="headline-lg text-balance">{headline}</h2>
      {subheadline && <p className="body-lg mt-5 text-balance">{subheadline}</p>}
    </div>
  );
}

interface PageHeroProps {
  eyebrow?: string;
  headline: string;
  subheadline?: string;
  image?: string | null;
  imageAlt?: string;
  compact?: boolean;
}

export function PageHero({
  eyebrow,
  headline,
  subheadline,
  image,
  imageAlt,
  compact,
}: PageHeroProps) {
  if (image) {
    return (
      <section className="relative flex min-h-[50vh] items-end md:min-h-[60vh]">
        <MediaImage
          src={image}
          alt={imageAlt || headline}
          className="absolute inset-0"
          overlay
          priority
        />
        <div className="grain relative z-10 w-full section-padding pb-12 md:pb-16">
          <div className="container-wide">
            {eyebrow && <p className="label-caps mb-4 text-fog">{eyebrow}</p>}
            <h1 className="headline-xl max-w-4xl">{headline}</h1>
            {subheadline && <p className="body-lg mt-5 max-w-xl">{subheadline}</p>}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={cn("gutter pt-36 md:pt-44", compact ? "pb-14 md:pb-20" : "pb-20 md:pb-28")}>
      <div className="container-wide">
        <h1 className="display-xl">{headline}</h1>
        {subheadline && <p className="mt-8 max-w-2xl text-lg leading-relaxed text-fog md:text-xl">{subheadline}</p>}
      </div>
    </section>
  );
}

interface CTABannerProps {
  headline: string;
  subheadline?: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  analyticsLabel?: string;
}

export function CTABanner({
  headline,
  subheadline,
  primaryLabel,
  primaryHref,
  secondaryLabel,
  secondaryHref,
  analyticsLabel = "cta_banner",
}: CTABannerProps) {
  return (
    <section className="section-padding bg-accent text-ink">
      <div className="container-wide">
        <h2 className="display-xl">{headline}</h2>
        {subheadline && <p className="mt-7 max-w-xl text-lg leading-relaxed md:text-xl">{subheadline}</p>}
        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Link
            href={primaryHref}
            onClick={() => trackEngagement({ event: "cta_click", label: `${analyticsLabel}_primary` })}
            className="inline-flex min-h-14 items-center bg-ink px-9 text-cream hover:bg-cream hover:text-ink"
          >
            {primaryLabel}
          </Link>
          {secondaryLabel && secondaryHref && (
            <Link
              href={secondaryHref}
              onClick={() => trackEngagement({ event: "cta_click", label: `${analyticsLabel}_secondary` })}
              className="inline-flex min-h-11 items-center underline underline-offset-8 hover:no-underline"
            >
              {secondaryLabel}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

export { MediaImage as CinematicImage };
