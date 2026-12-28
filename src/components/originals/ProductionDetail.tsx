import Link from "next/link";
import { ShareActions } from "@/components/originals/ShareActions";
import { LibraryGrid } from "@/components/originals/LibraryGrid";
import { OriginalsImage, ProductionPoster } from "@/components/originals/ProductionPoster";
import { Button } from "@/components/ui/Button";
import { isCastingOpen, type LibraryItem, type Production } from "@/lib/productions";
import { toVideoEmbed } from "@/lib/video-embed";

export function Player({ url, title }: { url: string; title: string }) {
  const embed = toVideoEmbed(url);
  return (
    <figure>
      <div className="relative aspect-video overflow-hidden bg-charcoal">
        {embed ? (
          <iframe src={embed} title={title} className="absolute inset-0 h-full w-full" allow="fullscreen; picture-in-picture" allowFullScreen loading="lazy" />
        ) : (
          <video src={url} controls playsInline preload="metadata" className="absolute inset-0 h-full w-full object-contain" aria-label={title} />
        )}
      </div>
      <figcaption className="mt-3 text-sm text-fog">{title}</figcaption>
    </figure>
  );
}

function Photos({ title, images, alt }: { title: string; images: string[]; alt: string }) {
  if (images.length === 0) return null;
  return (
    <section className="section-padding border-t border-stone/40">
      <div className="container-wide">
        <h2 className="headline-lg">{title}</h2>
        <ul className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
          {images.map((src, i) => (
            <li key={`${src}-${i}`} className="relative aspect-[4/5] overflow-hidden bg-charcoal">
              <OriginalsImage src={src} alt={`${alt}, ${i + 1} of ${images.length}`} sizes="(max-width: 768px) 50vw, 33vw" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function ProductionDetail({ production: p, related, url }: { production: Production; related: LibraryItem[]; url: string }) {
  const facts = [["Status", p.status], ["Type", p.category], ["Genre", p.genre], ["Release", p.releaseDate], ["Running time", p.runtime]].filter(([, v]) => v);
  const casting = isCastingOpen(p);
  return (
    <>
      <section className="section-padding pt-32! md:pt-40!">
        <div className="container-wide grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <ProductionPoster src={p.poster || p.banner} alt={p.posterAlt || `${p.title} poster`} title={p.title} sizes="(max-width: 1024px) 100vw, 40vw" priority />
          </div>
          <div className="lg:col-span-7">
            <Link href="/originals" className="inline-flex min-h-11 items-center text-sm text-fog hover:text-cream">← ÉLEVÉ Originals</Link>
            <h1 className="mt-4 font-display text-[clamp(3rem,7vw,6.5rem)] leading-[0.92] text-balance">{p.title}</h1>
            {p.logline && <p className="mt-6 max-w-xl text-xl leading-relaxed text-cream-dim">{p.logline}</p>}
            <dl className="mt-10 border-t border-stone">
              {facts.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[8rem_1fr] border-b border-stone/60 py-3 text-sm">
                  <dt className="text-fog">{k}</dt>
                  <dd className="text-cream">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              {casting && <Button variant="primary" href={`/casting/${p.slug}`}>Apply for a role</Button>}
              <ShareActions title={p.title} url={url} />
            </div>
          </div>
        </div>
      </section>

      {(p.filmUrl || p.trailerUrl) && (
        <section className="section-padding border-t border-stone/40" aria-label="Watch">
          <div className="container-wide space-y-12">
            {p.filmUrl && <Player url={p.filmUrl} title={`${p.title}, full production`} />}
            {p.trailerUrl && <Player url={p.trailerUrl} title={`${p.title}, trailer`} />}
          </div>
        </section>
      )}

      {p.synopsis && (
        <section className="section-padding border-t border-stone/40">
          <div className="container-wide grid gap-6 lg:grid-cols-12">
            <h2 className="headline-lg lg:col-span-5">Synopsis</h2>
            <p className="body-lg max-w-2xl whitespace-pre-line lg:col-span-7">{p.synopsis}</p>
          </div>
        </section>
      )}

      {casting && (
        <section className="section-padding border-t border-stone/40 bg-ink-soft">
          <div className="container-wide grid gap-8 lg:grid-cols-12">
            <h2 className="headline-lg lg:col-span-5">Open roles</h2>
            <ul className="border-t border-stone lg:col-span-7">
              {p.casting.roles.map((r) => (
                <li key={r.id} className="border-b border-stone py-5">
                  <Link href={`/casting/${p.slug}?role=${encodeURIComponent(r.id)}`} className="font-display text-2xl hover:text-accent">{r.title}</Link>
                  {r.description && <p className="mt-2 text-fog">{r.description}</p>}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {(p.cast.length > 0 || p.credits.length > 0) && (
        <section className="section-padding border-t border-stone/40">
          <div className="container-wide grid gap-14 md:grid-cols-2">
            {([["Cast", p.cast], ["Crew and credits", p.credits]] as const).map(([title, people]) =>
              people.length === 0 ? null : (
                <div key={title}>
                  <h2 className="headline-md">{title}</h2>
                  <dl className="mt-6 border-t border-stone">
                    {people.map((person, i) => (
                      <div key={`${person.name}-${i}`} className="grid grid-cols-2 gap-4 border-b border-stone/60 py-3">
                        <dt className="text-cream">
                          {"profileSlug" in person && person.profileSlug ? (
                            <Link href={`/talent/${person.profileSlug}`} className="underline decoration-accent underline-offset-4">{person.name}</Link>
                          ) : person.name}
                        </dt>
                        <dd className="text-right text-fog">{person.role}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )
            )}
          </div>
        </section>
      )}

      <Photos title="Stills" images={p.gallery} alt={`${p.title} still`} />
      <Photos title="Behind the scenes" images={p.bts} alt={`${p.title} behind the scenes`} />

      {related.length > 0 && (
        <section className="section-padding border-t border-stone/40">
          <div className="container-wide">
            <h2 className="headline-lg">Related productions</h2>
            <LibraryGrid items={related} />
          </div>
        </section>
      )}
    </>
  );
}
