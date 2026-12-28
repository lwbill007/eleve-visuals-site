import type { Metadata } from "next";
import Link from "next/link";
import { OriginalsLibrary } from "@/components/originals/OriginalsLibrary";
import { getLibrary } from "@/lib/productions-server";
import { buildPageMetadata } from "@/lib/seo/page-metadata";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "ÉLEVÉ Originals",
    description: "Films, editorials, documentaries and creative projects made by ÉLEVÉ, including the ÉLEVÉ Sessions series.",
    path: "/originals",
  });
}

export default async function OriginalsPage() {
  const items = await getLibrary();
  return (
    <>
      <section className="gutter pb-16 pt-36 md:pb-20 md:pt-44">
        <div className="container-wide">
          <h1 className="font-display leading-[0.86] tracking-[-0.045em]">
            <span className="block text-[clamp(3.6rem,15vw,19rem)]">ÉLEVÉ</span>
            <span className="block text-[clamp(3.6rem,15vw,19rem)] text-accent">Originals</span>
          </h1>
          <p className="mt-10 max-w-2xl text-lg leading-relaxed text-fog md:text-xl">
            Some stories need more than a still image. Originals is where ÉLEVÉ makes its own films, editorials, documentaries and creative projects.
          </p>
        </div>
      </section>
      <section className="pb-24 md:pb-36">
        <h2 className="sr-only">Productions</h2>
        {items.length > 0 ? <OriginalsLibrary items={items} /> : <p className="gutter body-lg">The first productions will appear here when they are ready to be seen.</p>}
      </section>
      <section className="section-padding bg-accent text-ink">
        <div className="container-wide grid gap-8 md:grid-cols-2">
          <h2 className="display-lg">Work on the next one.</h2>
          <div>
            <p className="text-lg leading-relaxed">Actors, models, crew, editors and artists of every kind can join the ÉLEVÉ talent network. Applying is free.</p>
            <p className="mt-6 flex flex-wrap gap-x-8">
              {[["/talent", "Join the talent network"], ["/casting", "See open casting"]].map(([href, label]) => (
                <Link key={href} href={href} className="inline-flex min-h-11 items-center underline underline-offset-8 hover:no-underline">{label}</Link>
              ))}
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
