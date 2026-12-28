"use client";

import Link from "next/link";
import type { PortfolioPageContent } from "@/lib/types";

export function PortfolioStats({ stats }: { stats: PortfolioPageContent["stats"] }) {
  if (!stats.length) return null;

  return (
    <section className="border-t border-ink/30">
      <div className="container-wide section-padding py-12 md:py-16">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4 md:gap-6">
          {stats.map((stat) => (
            <div key={stat.label} className="text-center md:text-left">
              <p className="font-display text-3xl md:text-4xl">{stat.value}</p>
              <p className="mt-2 text-sm text-ink/65">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PortfolioEmptyState({
  emptyState,
}: {
  emptyState: PortfolioPageContent["emptyState"];
}) {
  return (
    <div className="py-24 text-center">
      <p className="font-display text-3xl md:text-4xl">{emptyState.headline}</p>
      <p className="body-lg mx-auto mt-4 max-w-lg text-ink/70">{emptyState.subheadline}</p>
      {emptyState.ctaLabel && emptyState.ctaHref && (
        <div className="mt-8">
          <Link href={emptyState.ctaHref} className="inline-flex min-h-12 items-center bg-ink px-8 text-cream">
            {emptyState.ctaLabel}
          </Link>
        </div>
      )}
    </div>
  );
}
