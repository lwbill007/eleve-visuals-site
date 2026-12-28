import Link from "next/link";
import type { ServicesProcessStep } from "@/lib/types";

export function ServicesProcess({
  headline,
  subheadline,
  steps,
  moreHref,
  moreLabel,
}: {
  headline: string;
  subheadline: string;
  steps: ServicesProcessStep[];
  moreHref: string;
  moreLabel: string;
}) {
  return (
    <section className="section-padding bg-ink">
      <div className="container-wide">
        <div className="grid items-end gap-6 lg:grid-cols-12">
          <h2 className="display-lg lg:col-span-7">{headline}</h2>
          <p className="max-w-lg text-lg leading-relaxed text-fog lg:col-span-5">{subheadline}</p>
        </div>
        <ol className="mt-14 border-t border-cream/50">
          {steps.map((step) => (
            <li key={step.title} className="grid gap-3 border-b border-stone py-8 md:grid-cols-12 md:items-baseline">
              <h3 className="font-display text-4xl md:col-span-7 md:text-6xl">{step.title}</h3>
              <p className="max-w-lg text-lg leading-relaxed text-fog md:col-span-5">{step.description}</p>
            </li>
          ))}
        </ol>
        <Link href={moreHref} className="mt-8 inline-flex min-h-11 items-center underline decoration-accent underline-offset-8 hover:text-accent">
          {moreLabel}
        </Link>
      </div>
    </section>
  );
}
