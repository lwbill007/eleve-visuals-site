import Image from "next/image";
import Link from "next/link";
import type { AboutContent } from "@/lib/types";

export function HomeFounderIntro({ about }: { about: AboutContent }) {
  return (
    <section className="grid bg-ink lg:grid-cols-2" aria-labelledby="home-founder">
      <div className="relative aspect-square bg-charcoal lg:aspect-auto lg:min-h-[92svh]">
        {about.image && (
          <Image src={about.image} alt={about.imageAlt || about.headline} fill loading="lazy" className="object-cover" sizes="(max-width: 1024px) 100vw, 50vw" />
        )}
      </div>
      <div className="flex flex-col justify-center px-5 py-16 md:px-8 lg:px-16">
        <h2 id="home-founder" className="font-display text-[clamp(3rem,5.4vw,6.5rem)] leading-[0.92] tracking-[-0.04em] text-balance">
          Directed from first idea to final frame.
        </h2>
        <p className="mt-8 max-w-xl text-lg leading-relaxed text-fog">
          {about.intro || "Bill Cook leads concept, photography, film, and finish — so every format belongs to the same world."}
        </p>
        <Link href="/about" className="mt-8 inline-flex min-h-11 w-fit items-center underline decoration-accent underline-offset-8 hover:text-accent">
          Meet Bill
        </Link>
      </div>
    </section>
  );
}
