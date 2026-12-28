"use client";

import Link from "next/link";
import type { PortfolioItemDTO } from "@/lib/types";
import { resolvePortfolioCoverImage } from "@/lib/portfolio-utils";
import { WorkWall } from "@/components/portfolio/WorkWall";
import { trackEngagement } from "@/lib/analytics-client";

export function HomeFeaturedWork({ items }: { items: PortfolioItemDTO[] }) {
  const stories = items.filter((item) => resolvePortfolioCoverImage(item.image, item.gallery)).slice(0, 4);

  return (
    <section className="section-padding bg-cream text-ink" aria-labelledby="home-work">
      <div className="container-wide">
        <div className="flex flex-wrap items-end justify-between gap-6 pb-10 md:pb-16">
          <h2 id="home-work" className="font-display text-[clamp(3.6rem,11vw,13rem)] leading-[0.82] tracking-[-0.05em]">Client work</h2>
          <Link
            href="/portfolio"
            onClick={() => trackEngagement({ event: "cta_click", path: "/", label: "featured_work_all" })}
            className="inline-flex min-h-11 items-center underline underline-offset-8 hover:text-accent-dim"
          >
            See all work
          </Link>
        </div>
        <WorkWall items={stories} path="/" />
      </div>
    </section>
  );
}
