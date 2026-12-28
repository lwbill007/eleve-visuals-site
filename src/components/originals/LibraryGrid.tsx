import Link from "next/link";
import { ProductionPoster } from "@/components/originals/ProductionPoster";
import type { LibraryItem } from "@/lib/productions";

export function LibraryGrid({ items }: { items: LibraryItem[] }) {
  return (
    <ul className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.slug}>
          <Link href={`/originals/${item.slug}`} className="group block">
            <ProductionPoster src={item.poster} alt={item.posterAlt} title={item.title} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
            <span className="mt-4 flex items-baseline justify-between gap-4">
              <span className="font-display text-3xl group-hover:text-accent">{item.title}</span>
              <span className="shrink-0 text-sm text-accent">{item.status}</span>
            </span>
            <span className="mt-1 block text-sm text-fog">{item.meta}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
