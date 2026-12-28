import Image from "next/image";
import Link from "next/link";
import type { LibraryItem } from "@/lib/productions";

/** One production across the whole screen: all its artwork at one height, uncropped, then its title. */
export function ProductionBillboard({ item }: { item: LibraryItem }) {
  return (
    <article className="mt-14 md:mt-24">
      <Link href={`/originals/${item.slug}`} className="group block">
        <span className="flex snap-x gap-1.5 overflow-x-auto [scrollbar-width:none] md:overflow-hidden [&::-webkit-scrollbar]:hidden">
          {item.artwork.map((src, i) => (
            <Image
              key={src}
              src={src}
              alt={i === 0 ? item.posterAlt : ""}
              width={1600}
              height={900}
              loading="lazy"
              sizes="(max-width: 768px) 150vw, 80vw"
              className="h-[74vw] w-auto max-w-none shrink-0 snap-start md:h-[34.5vw]"
            />
          ))}
        </span>
        <span className="mt-6 flex flex-col gap-3 px-5 md:flex-row md:items-end md:justify-between md:px-8 lg:px-12">
          <span className="font-display text-[clamp(2.8rem,6vw,7rem)] leading-[0.9] tracking-[-0.035em] group-hover:text-accent">{item.title}</span>
          <span className="text-fog md:max-w-sm md:text-right">
            {item.line && <span className="block text-cream">{item.line}</span>}
            <span className="mt-1 block text-sm">{item.meta} · {item.status}</span>
          </span>
        </span>
      </Link>
    </article>
  );
}
