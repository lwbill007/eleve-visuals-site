"use client";

import { useState } from "react";
import type { PortfolioItemDTO, PortfolioPageContent } from "@/lib/types";
import { WorkWall } from "./WorkWall";
import { PortfolioEmptyState } from "./PortfolioStats";

/** Every project on one wall. Filters appear only for categories that have work in them. */
export function PortfolioWorkGallery({
  items,
  categories,
  emptyState,
}: {
  items: PortfolioItemDTO[];
  categories: string[];
  emptyState: PortfolioPageContent["emptyState"];
}) {
  const [active, setActive] = useState("All");
  const used = categories.filter((category) => items.some((item) => item.category === category));
  const shown = active === "All" ? items : items.filter((item) => item.category === active);

  return (
    <div className="gutter pb-24 md:pb-36">
      <div className="container-wide">
        <h2 className="sr-only">Projects</h2>
        {used.length > 1 && (
          <div role="group" aria-label="Filter projects" className="mb-10 flex flex-wrap gap-x-7 border-t border-ink pt-3 md:mb-14">
            {["All", ...used].map((category) => (
              <button
                key={category}
                type="button"
                aria-pressed={active === category}
                onClick={() => setActive(category)}
                className={`min-h-11 underline-offset-8 ${active === category ? "underline" : "text-ink/65 hover:text-ink"}`}
              >
                {category}
              </button>
            ))}
          </div>
        )}
        <p className="sr-only" aria-live="polite">{shown.length} {shown.length === 1 ? "project" : "projects"}</p>
        {shown.length === 0 ? <PortfolioEmptyState emptyState={emptyState} /> : <WorkWall key={active} items={shown} path="/portfolio" />}
      </div>
    </div>
  );
}
