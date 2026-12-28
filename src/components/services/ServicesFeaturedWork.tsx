import Image from "next/image";
import Link from "next/link";
import type { PortfolioItemDTO } from "@/lib/types";
import { resolvePortfolioCoverImage } from "@/lib/portfolio-utils";

/** Recent projects in one row at a single height. The row scrolls sideways when it is wider than the screen. */
export function ServicesFeaturedWork({ headline, subheadline, items }: { headline: string; subheadline: string; items: PortfolioItemDTO[] }) {
  const shown = items.filter((item) => resolvePortfolioCoverImage(item.image, item.gallery));
  if (shown.length === 0) return null;

  return (
    <section className="border-t border-stone bg-ink py-20 md:py-28" aria-label={headline}>
      <div className="gutter flex flex-wrap items-end justify-between gap-6">
        <div>
          <h2 className="display-lg">{headline}</h2>
          <p className="mt-4 max-w-xl text-lg text-fog">{subheadline}</p>
        </div>
        <Link href="/portfolio" className="inline-flex min-h-11 items-center underline decoration-accent underline-offset-8 hover:text-accent">
          See all work
        </Link>
      </div>
      <ul className="mt-12 flex gap-1.5 overflow-x-auto">
        {shown.map((item) => (
          <li key={item.id} className="shrink-0">
            <Link href={`/portfolio/${item.slug}`} className="group block">
              <Image
                src={resolvePortfolioCoverImage(item.image, item.gallery)!}
                alt={item.imageAlt || item.title}
                width={800}
                height={1200}
                loading="lazy"
                sizes="(max-width: 768px) 90vw, 45vw"
                className="h-[52svh] w-auto max-w-none md:h-[64svh]"
              />
              <span className="block px-1 py-4 font-display text-2xl group-hover:text-accent">{item.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
