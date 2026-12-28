import Link from "next/link";

export interface ServiceIndexEntry {
  slug: string;
  name: string;
  price: string | null;
}

/** Title, then a plain index of the services with their real starting prices. */
export function ServicesHero({
  headline,
  subheadline,
  videoUrl,
  index,
}: {
  headline: string;
  subheadline: string;
  videoUrl: string | null;
  index: ServiceIndexEntry[];
}) {
  return (
    <section className="gutter pb-16 pt-36 md:pb-24 md:pt-44">
      <div className="container-wide">
        <h1 className="display-xl">{headline}</h1>
        <div className="mt-10 grid gap-10 md:mt-14 lg:grid-cols-12">
          <p className="max-w-xl text-lg leading-relaxed text-fog md:text-xl lg:col-span-5">{subheadline}</p>
          <ul className="border-t border-stone lg:col-span-6 lg:col-start-7">
            {index.map((entry) => (
              <li key={entry.slug} className="border-b border-stone">
                <Link href={`#${entry.slug}`} className="flex min-h-14 flex-wrap items-center justify-between gap-x-6 py-3 hover:text-accent">
                  <span className="font-display text-2xl md:text-3xl">{entry.name}</span>
                  {entry.price && <span className="text-fog">{entry.price}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {videoUrl && <video src={videoUrl} autoPlay muted loop playsInline preload="metadata" className="mt-14 max-h-[90svh] w-full object-cover" />}
    </section>
  );
}
