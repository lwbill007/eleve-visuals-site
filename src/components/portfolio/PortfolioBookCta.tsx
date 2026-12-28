"use client";

import Link from "next/link";
import { trackEngagement } from "@/lib/analytics-client";

export function PortfolioBookCta({ slug }: { slug: string }) {
  return (
    <Link
      href="/book"
      onClick={() =>
        trackEngagement({
          event: "cta_click",
          path: `/portfolio/${slug}`,
          label: "book_this_style",
        })
      }
      className="inline-flex min-h-14 items-center bg-ink px-9 text-cream hover:bg-cream hover:text-ink"
    >
      Start a Project
    </Link>
  );
}
