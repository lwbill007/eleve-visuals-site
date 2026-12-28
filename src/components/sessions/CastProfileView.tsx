import Image from "next/image";
import Link from "next/link";
import { ProductionPoster } from "@/components/originals/ProductionPoster";
import { Row } from "@/components/talent/PageParts";
import { CAST_ROLE_LABELS, castLinks } from "@/lib/cast";
import type { CastProfile } from "@/lib/cast-server";
import { StillsWall } from "./StillsWall";

export function CastProfileView({ profile: p }: { profile: CastProfile }) {
  const back = p.isAlumni ? { href: "/alumni", label: "Alumni" } : { href: "/originals/sessions", label: "ÉLEVÉ Sessions" };
  const links = castLinks(p);
  const photos = p.photos.filter((src) => src !== p.coverPhoto);
  const seenIn = [...p.productions, ...p.volumes.map((v) => ({ ...v, role: CAST_ROLE_LABELS[v.role] }))];
  return (
    <>
      <section className="section-padding pt-32! md:pt-40!">
        <div className="container-wide grid gap-10 lg:grid-cols-12 lg:gap-16">
          {p.coverPhoto ? (
            <div className="lg:col-span-6">
              <Image src={p.coverPhoto} alt={p.name} width={1200} height={1600} priority sizes="(max-width: 1024px) 100vw, 50vw" className="h-auto w-full" />
            </div>
          ) : null}
          <div className="lg:col-span-6 lg:self-end">
            <Link href={back.href} className="inline-flex min-h-11 items-center text-fog hover:text-cream">← {back.label}</Link>
            <h1 className="mt-2 font-display text-[clamp(4.5rem,11vw,13rem)] leading-[0.86] tracking-[-0.045em] break-words">{p.name}</h1>
            <p className="mt-6 text-xl">{[p.roles.map((r) => CAST_ROLE_LABELS[r]).join(", "), p.city].filter(Boolean).join(", ")}</p>
            {p.bio ? (
              <div className="mt-8 max-w-xl space-y-4 text-lg leading-relaxed text-fog">
                {p.bio.split("\n").filter(Boolean).map((t, i) => <p key={i}>{t}</p>)}
              </div>
            ) : null}
            {links.length > 0 ? (
              <p className="mt-6 flex flex-wrap gap-x-6">
                {links.map((l) => <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline decoration-accent underline-offset-8 hover:text-accent">{l.label}</a>)}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {seenIn.length > 0 ? (
        <section className="section-padding bg-cream text-ink">
          <div className="container-wide">
            <h2 className="display-lg mb-12">Seen in</h2>
            <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {seenIn.map((v) => (
                <li key={`${v.slug}-${v.role}`}>
                  <Link href={`/originals/${v.slug}`} className="group block">
                    <ProductionPoster src={v.poster} alt="" title={v.title} sizes="(max-width: 640px) 100vw, 33vw" />
                    <span className="mt-4 flex items-baseline justify-between gap-4">
                      <span className="font-display text-3xl group-hover:underline group-hover:decoration-1 group-hover:underline-offset-8 md:text-4xl">{v.title}</span>
                      <span>{v.role}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {photos.length > 0 ? (
        <section className="section-padding">
          <div className="container-wide">
            <h2 className="display-lg mb-12">Photographs</h2>
            <StillsWall items={photos.map((src, i) => ({ type: "image" as const, src, alt: `${p.name}, photograph ${i + 1}` }))} />
          </div>
        </section>
      ) : null}

      {p.awards.length > 0 ? (
        <Row title="Awards">
          <ul className="border-t border-stone">
            {p.awards.map((a, i) => (
              <li key={i} className="border-b border-stone py-4">
                <span className="font-display text-2xl">{a.name}</span>
                <span className="mt-1 block text-fog">{[a.category, a.volume, a.year].filter(Boolean).join(", ")}</span>
                {a.reason ? <span className="mt-1 block">{a.reason}</span> : null}
              </li>
            ))}
          </ul>
        </Row>
      ) : null}
      {p.futureCollaborations ? <Row title="What’s next"><p className="text-lg leading-relaxed">{p.futureCollaborations}</p></Row> : null}
    </>
  );
}
