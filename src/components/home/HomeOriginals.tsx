import Link from "next/link";
import { ProductionBillboard } from "@/components/originals/ProductionBillboard";
import type { LibraryItem } from "@/lib/productions";

/** The featured production first, then recent releases. */
export function HomeOriginals({ items }: { items: LibraryItem[] }) {
  const featured = items.find((i) => i.featured) ?? items.find((i) => i.status === "Released") ?? items[0];
  const shown = featured ? [featured, ...items.filter((i) => i !== featured && i.status === "Released")].slice(0, 3) : [];

  return (
    <section className="bg-ink py-20 md:py-32" aria-labelledby="home-originals">
      <div className="flex flex-wrap items-end justify-between gap-6 px-5 md:px-8 lg:px-12">
        <div>
          <h2 id="home-originals" className="font-display text-[clamp(3.2rem,11vw,13rem)] leading-[0.82] tracking-[-0.05em]">ÉLEVÉ Originals</h2>
          <p className="mt-6 text-lg text-fog md:text-xl">Films, Editorials, Documentaries</p>
        </div>
        <Link href="/originals" className="inline-flex min-h-11 items-center underline decoration-accent underline-offset-8 hover:text-accent">
          See every production
        </Link>
      </div>

      {shown.map((item) => (
        <ProductionBillboard key={item.slug} item={item} />
      ))}
    </section>
  );
}
