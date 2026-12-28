import type { ServicesPillar } from "@/lib/types";

export function ServicesWhyEleve({ headline, items }: { headline: string; items: ServicesPillar[] }) {
  return (
    <section className="section-padding border-t border-stone bg-ink">
      <div className="container-wide grid gap-12 lg:grid-cols-12">
        <h2 className="display-lg lg:col-span-5">{headline}</h2>
        <dl className="border-t border-cream/50 lg:col-span-7">
          {items.map((item) => (
            <div key={item.title} className="grid gap-2 border-b border-stone py-6 md:grid-cols-2 md:gap-8">
              <dt className="font-display text-2xl md:text-3xl">{item.title}</dt>
              <dd className="leading-relaxed text-fog">{item.description}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
