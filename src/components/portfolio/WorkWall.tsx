"use client";

import Image from "next/image";
import Link from "next/link";
import type { PortfolioItemDTO } from "@/lib/types";
import { resolvePortfolioCoverImage } from "@/lib/portfolio-utils";
import { trackEngagement } from "@/lib/analytics-client";

/** Two photographs to a row, one larger than the other, hung at different heights. */
const PLACES = ["md:col-span-5", "md:col-span-7 md:mt-36", "md:col-span-7", "md:col-span-5 md:mt-36"];

/** Photographs at their own proportions, never cropped. For light sections. */
export function WorkWall({ items, path }: { items: PortfolioItemDTO[]; path: string }) {
  return (
    <div className="grid items-start gap-x-8 gap-y-14 md:grid-cols-12 md:gap-y-24">
      {items.map((item, i) => {
        const cover = resolvePortfolioCoverImage(item.image, item.gallery);
        const alone = i === items.length - 1 && i % 2 === 0;
        return (
          <Link
            key={item.id}
            href={`/portfolio/${item.slug}`}
            onClick={() => trackEngagement({ event: "cta_click", path, label: `featured_story_${item.slug}` })}
            className={`group block ${alone ? "md:col-span-6 md:col-start-4" : PLACES[i % 4]}`}
          >
            {cover ? (
              <Image
                src={cover}
                alt={item.imageAlt || item.title}
                width={1200}
                height={1500}
                priority={path === "/portfolio" && i === 0}
                loading={path === "/portfolio" && i === 0 ? undefined : "lazy"}
                sizes="(max-width: 768px) 100vw, 55vw"
                className="h-auto w-full"
              />
            ) : (
              <span className="block aspect-[4/5] bg-ink/10" />
            )}
            <span className="mt-4 flex items-baseline justify-between gap-4">
              <span className="font-display text-3xl leading-tight group-hover:underline group-hover:decoration-1 group-hover:underline-offset-8 md:text-4xl">{item.title}</span>
              <span className="shrink-0 text-sm text-ink/65">{[item.category, item.year].filter(Boolean).join(", ")}</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
