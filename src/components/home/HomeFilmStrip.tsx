"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import type { HeroContent } from "@/lib/types";
import { trackEngagement, trackFunnel } from "@/lib/analytics-client";

export interface StripFrame {
  src: string;
  alt: string;
  href: string;
}

/** Opening screen: real frames at their own proportions, drifting like film above the headline. */
export function HomeFilmStrip({ hero, frames, experimentId }: { hero: HeroContent; frames: StripFrame[]; experimentId?: string | null }) {
  const strip = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);

  // Widths are only known once the frames have loaded, so the drift starts after that.
  useEffect(() => {
    let live = true;
    const images = [...(strip.current?.querySelectorAll("img") ?? [])];
    Promise.all(
      images.map((img) => (img.complete ? null : new Promise((done) => {
        img.addEventListener("load", done, { once: true });
        img.addEventListener("error", done, { once: true });
      }))),
    ).then(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, []);

  return (
    <section
      className="flex min-h-[100svh] flex-col bg-ink pt-[5.5rem] md:pt-24"
      aria-label="Hero"
      data-experiment-slot="hero"
      data-experiment-id={experimentId || undefined}
    >
      <div ref={strip} className="film-strip relative overflow-hidden" data-paused={paused}>
        <div className={`flex w-max ${ready ? "film-drift" : ""}`}>
          {[0, 1].map((copy) => (
            <ul key={copy} className="flex shrink-0 gap-1.5 pr-1.5" aria-hidden={copy === 1 || undefined}>
              {frames.map((frame, i) => (
                <li key={frame.src} className="shrink-0">
                  <Link href={frame.href} tabIndex={copy === 1 ? -1 : undefined} className="block">
                    <Image
                      src={frame.src}
                      alt={copy === 1 ? "" : frame.alt}
                      width={800}
                      height={1200}
                      priority={copy === 0 && i < 3}
                      loading={copy === 0 && i < 3 ? undefined : "eager"}
                      sizes="(max-width: 768px) 90vw, 50vw"
                      className="h-[46svh] w-auto max-w-none md:h-[56svh]"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setPaused((v) => !v)}
          aria-label={paused ? "Play the moving photos" : "Pause the moving photos"}
          className="absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center bg-ink/70 text-cream hover:bg-ink motion-reduce:hidden"
        >
          <svg viewBox="0 0 12 12" className="h-3 w-3" fill="currentColor" aria-hidden>
            {paused ? <path d="M2 1l9 5-9 5z" /> : <path d="M2 1h3v10H2zM7 1h3v10H7z" />}
          </svg>
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-center gap-7 px-5 py-8 md:px-8 lg:px-12">
        <h1 className="font-display text-[clamp(3.1rem,7.1vw,10rem)] leading-[0.92] tracking-[-0.045em] text-balance">{hero.headline}</h1>
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-lg text-cream-dim md:text-xl">{hero.subheadline}</p>
            {hero.description ? <p className="mt-2 max-w-lg text-sm leading-relaxed text-fog">{hero.description}</p> : null}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              variant="primary"
              size="lg"
              href={hero.primaryCta.href || "/portfolio"}
              onClick={() => {
                trackEngagement({ event: "cta_click", path: "/", label: "hero_primary" });
                trackFunnel("hero_cta_clicked", { metadata: { cta: "primary" } });
              }}
            >
              {hero.primaryCta.label}
            </Button>
            <Button
              variant="secondary"
              size="lg"
              href={hero.secondaryCta.href || "/book"}
              onClick={() => {
                trackEngagement({ event: "cta_click", path: "/", label: "hero_secondary" });
                trackFunnel("hero_cta_clicked", { metadata: { cta: "secondary" } });
              }}
            >
              {hero.secondaryCta.label}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
