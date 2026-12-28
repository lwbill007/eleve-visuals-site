"use client";

import { useEffect, useState } from "react";
import {
  BOOKING_PACKAGES,
  PACKAGE_FAMILY_LABELS,
  formatPackagePrice,
  type BookingPackage,
  type PackageFamily,
} from "@/lib/booking-packages";
import { cn } from "@/lib/utils";

const FAMILIES: PackageFamily[] = ["portrait", "motion", "partnership"];

const FAMILY_PROMPTS: Record<PackageFamily, string> = {
  portrait: "Portraits, personal brands, editorials and campaign stills.",
  motion: "Reels, launch content, promotional films and brand stories.",
  partnership: "Photography and film every month. Starts with three months, and unused time does not roll over.",
};

export function PackageShowcase({
  selectedId,
  onSelect,
  error,
}: {
  selectedId: string;
  onSelect: (pkg: BookingPackage) => void;
  error?: string;
}) {
  const selectedPkg = BOOKING_PACKAGES.find((pkg) => pkg.id === selectedId);
  const [family, setFamily] = useState<PackageFamily>(selectedPkg?.family ?? "portrait");
  const packages = BOOKING_PACKAGES.filter((pkg) => pkg.family === family);

  useEffect(() => {
    if (selectedPkg) setFamily(selectedPkg.family);
  }, [selectedPkg]);

  return (
    <div>
      <h2 className="display-lg max-w-5xl">What are we making?</h2>

      <div className="mt-10 grid border-b border-cream sm:flex sm:gap-10" role="tablist" aria-label="Choose a service">
        {FAMILIES.map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={family === item}
            onClick={() => setFamily(item)}
            className={cn(
              "-mb-px min-h-14 border-b-4 text-left font-display text-3xl leading-tight md:text-4xl",
              family === item ? "border-cream" : "border-transparent text-fog hover:text-cream"
            )}
          >
            {PACKAGE_FAMILY_LABELS[item]}
          </button>
        ))}
      </div>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed">{FAMILY_PROMPTS[family]}</p>

      <div id="packageId" className="mt-12 grid gap-y-14 lg:grid-cols-3" role="radiogroup" aria-label="Packages">
        {packages.map((pkg) => {
          const selected = selectedId === pkg.id;
          return (
            <article
              key={pkg.id}
              className="flex h-full flex-col border-t border-cream/40 pt-6 lg:border-t-0 lg:border-l lg:px-8 lg:pt-0 lg:first:border-l-0 lg:first:pl-0 lg:last:pr-0"
            >
              <h3 className="font-display text-3xl md:text-4xl">{pkg.name}</h3>
              <p className="mt-5">
                <span className="block">From</span>
                <span className="block font-display text-[clamp(4rem,6.5vw,7.5rem)] leading-[0.9] tracking-[-0.04em]">
                  {formatPackagePrice(pkg.startingPrice)}
                </span>
                {pkg.billing === "monthly" ? <span className="mt-2 block">per month</span> : null}
              </p>
              <p className="mt-6 text-lg leading-relaxed lg:min-h-28">{pkg.description}</p>
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onSelect(pkg)}
                className={cn(
                  "mt-6 min-h-14 w-full px-6 transition-colors",
                  selected ? "bg-accent" : "bg-cream text-ink hover:bg-cream-dim"
                )}
              >
                {selected ? `${pkg.name} selected` : `Choose ${pkg.name}`}
              </button>
              <h4 className="sr-only">Included</h4>
              <ul className="mt-8 border-t border-cream/40">
                {pkg.included.map((item) => (
                  <li key={item} className="border-b border-cream/20 py-2.5 leading-snug">{item}</li>
                ))}
              </ul>
              <p className="mt-5">Delivery: {pkg.estimatedTimeline}</p>
              <details className="mt-2">
                <summary className="min-h-11 cursor-pointer py-2.5 underline underline-offset-4">What costs extra, and how it works</summary>
                <div className="space-y-5 pt-2 pb-4 leading-relaxed">
                  <ul className="list-disc space-y-1.5 pl-5">
                    {pkg.notIncluded.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <p>{pkg.experience}</p>
                  <div>
                    <h5 className="font-display text-xl">What we need from you</h5>
                    <ul className="mt-2 list-disc space-y-1.5 pl-5">
                      {pkg.clientExpectations.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  {pkg.faq.map((item) => (
                    <div key={item.q}>
                      <h5 className="font-display text-xl">{item.q}</h5>
                      <p className="mt-1">{item.a}</p>
                    </div>
                  ))}
                </div>
              </details>
            </article>
          );
        })}
      </div>

      {error ? <p className="field-error mt-8 text-lg" role="alert">{error}</p> : null}
    </div>
  );
}
