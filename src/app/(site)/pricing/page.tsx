import type { Metadata } from "next";
import Link from "next/link";
import {
  APPROVED_PRICING_PACKAGES,
  MEDIA_DELIVERY_DEFINITIONS,
  PRICING_FAMILY_LABELS,
  type PricingFamily,
} from "@/lib/pricing-config";
import { formatPackagePrice } from "@/lib/booking-packages";
import { buildPageMetadata } from "@/lib/seo/page-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Pricing",
    description:
      "Transparent starting prices for ÉLEVÉ photography, video production, and monthly creative partnerships in Sacramento and the Bay Area.",
    path: "/pricing",
  });
}

const FAMILIES: PricingFamily[] = ["portrait", "motion", "partnership"];

const HEADLINES: Record<PricingFamily, string> = {
  portrait: "Focused portraits to editorial production",
  motion: "Defined edits, no vague video bundles",
  partnership: "Recurring production with protected capacity",
};

/** Each family has its own colour, so the three never blur together while scrolling. */
const LOOKS: Record<PricingFamily, { section: string; line: string; faint: string; button: string }> = {
  portrait: { section: "bg-cream text-ink", line: "border-ink/40", faint: "border-ink/20", button: "bg-ink text-cream hover:bg-accent hover:text-ink" },
  motion: { section: "bg-ink text-cream", line: "border-cream/40", faint: "border-stone", button: "bg-cream text-ink hover:bg-accent" },
  partnership: { section: "bg-accent text-ink", line: "border-ink/50", faint: "border-ink/25", button: "bg-ink text-cream hover:bg-cream hover:text-ink" },
};

function startingRate(family: PricingFamily) {
  const cheapest = APPROVED_PRICING_PACKAGES.filter((pkg) => pkg.family === family).reduce((a, b) => (b.price < a.price ? b : a));
  return formatPackagePrice(cheapest.price) + (cheapest.billing === "monthly" ? "/month" : "");
}

export default function PricingPage() {
  return (
    <>
      <section className="gutter pb-16 pt-36 md:pb-24 md:pt-44">
        <div className="container-wide">
          <h1 className="display-xl">Cinematic work, scaled to the story.</h1>
          <div className="mt-10 grid gap-10 md:mt-14 lg:grid-cols-12">
            <p className="max-w-xl text-lg leading-relaxed text-fog md:text-xl lg:col-span-5">
              Start with a focused experience, add creative direction when it matters, or build a
              complete production. Every level shows its real scope before you inquire.
            </p>
            <ul className="border-t border-stone lg:col-span-6 lg:col-start-7">
              {FAMILIES.map((family) => (
                <li key={family} className="border-b border-stone">
                  <Link href={`#${family}`} className="flex min-h-14 flex-wrap items-center justify-between gap-x-6 py-3 hover:text-accent">
                    <span className="font-display text-2xl md:text-3xl">{PRICING_FAMILY_LABELS[family]}</span>
                    <span className="text-fog">From {startingRate(family)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {FAMILIES.map((family) => {
        const look = LOOKS[family];
        return (
          <section key={family} id={family} className={`section-padding scroll-mt-16 ${look.section}`}>
            <div className="container-wide">
              <p className="text-lg">{PRICING_FAMILY_LABELS[family]}</p>
              <h2 className="display-lg mt-3 max-w-6xl">{HEADLINES[family]}</h2>
              <div className="mt-14 grid gap-y-16 lg:mt-20 lg:grid-cols-3">
                {APPROVED_PRICING_PACKAGES.filter((pkg) => pkg.family === family).map((pkg) => (
                  <article key={pkg.id} className={`flex h-full flex-col border-t pt-6 lg:border-l lg:border-t-0 lg:px-8 lg:pt-0 lg:first:border-l-0 lg:first:pl-0 lg:last:pr-0 ${look.line}`}>
                    <h3 className="font-display text-3xl md:text-4xl">{pkg.name}</h3>
                    <p className="mt-6">
                      <span className="block">From</span>
                      <span className="block font-display text-[clamp(4rem,7vw,8rem)] leading-[0.9] tracking-[-0.04em]">{formatPackagePrice(pkg.price)}</span>
                      {pkg.billing === "monthly" && <span className="mt-2 block">per month</span>}
                    </p>
                    <p className="mt-6 text-lg leading-relaxed lg:min-h-28">{pkg.description}</p>
                    <h4 className="sr-only">Included</h4>
                    <ul className={`mt-6 border-t ${look.line}`}>
                      {pkg.included.map((item) => (
                        <li key={item} className={`border-b py-2.5 leading-snug ${look.faint}`}>{item}</li>
                      ))}
                    </ul>
                    <div className="mt-auto pt-8">
                      <p>Delivery: {pkg.estimatedTimeline}</p>
                      <Link href={`/book?package=${pkg.id}`} className={`mt-5 flex min-h-14 items-center justify-center px-6 text-center ${look.button}`}>
                        Inquire about {pkg.name}
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        );
      })}

      <section className="section-padding bg-ink">
        <div className="container-wide grid gap-12 lg:grid-cols-12">
          <h2 className="display-lg lg:col-span-5">Know what each deliverable means.</h2>
          <dl className="border-t border-cream/50 lg:col-span-7">
            {[
              ["Lightly Edited Clip", MEDIA_DELIVERY_DEFINITIONS.lightlyEditedClip],
              ["Standard Reel", MEDIA_DELIVERY_DEFINITIONS.standardReel],
              ["Advanced Promotional Film", MEDIA_DELIVERY_DEFINITIONS.advancedPromotionalFilm],
              ["Raw Clip", MEDIA_DELIVERY_DEFINITIONS.rawClip],
            ].map(([title, description]) => (
              <div key={title} className="border-b border-stone py-7">
                <dt className="font-display text-3xl">{title}</dt>
                <dd className="mt-3 max-w-2xl leading-relaxed text-fog">{description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="section-padding bg-cream text-ink">
        <div className="container-wide grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="display-lg">When the project exceeds a package.</h2>
            <p className="mt-8 max-w-2xl text-lg leading-relaxed text-ink/75">
              Paid advertising, broad commercial usage, raw footage, events, travel, studio,
              additional crew, talent, multi-camera production, advanced graphics, and complex
              campaigns receive a written custom proposal.
            </p>
            <Link href="/book" className="mt-10 inline-flex min-h-14 items-center bg-ink px-9 text-cream hover:bg-accent hover:text-ink">
              Start an inquiry
            </Link>
          </div>
          <div className="lg:col-span-5">
            <h3 className="font-display text-3xl md:text-4xl">Before you reserve</h3>
            <ul className="mt-6 border-t border-ink">
              {[
                "Projects use a defined proposal, contract, and payment schedule.",
                "Monthly partnerships have a three-month initial term and no rollover.",
                "Travel and third-party production costs are quoted separately.",
                "Casting for ÉLEVÉ Originals is separate, and applying is free.",
              ].map((line) => (
                <li key={line} className="border-b border-ink/25 py-4 leading-relaxed">{line}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
