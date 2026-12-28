import Image from "next/image";
import Link from "next/link";
import type { CastMemberDTO, SessionVolumeDTO } from "@/lib/types";
import { getSessionCtaMessage } from "@/lib/session-volume";
import { CAST_ROLE_LABELS, castDisplayName, castLinks } from "@/lib/cast";
import { volumeToItem } from "@/lib/productions";
import { Player } from "@/components/originals/ProductionDetail";
import { ProductionBillboard } from "@/components/originals/ProductionBillboard";
import { ShareActions } from "@/components/originals/ShareActions";
import { Row } from "@/components/talent/PageParts";
import { CastWall } from "./CastWall";
import { SessionCountdown } from "./SessionCountdown";
import { StillsWall } from "./StillsWall";

const paragraphs = (text: string) => text.split("\n").filter(Boolean);
const isDirectAudio = (url: string) => /\.(mp3|wav|m4a|ogg|aac|flac)(\?|#|$)/i.test(url);

function playlistEmbed(url: string): string | null {
  const spotify = url.match(/spotify\.com\/(playlist|album|track)\/([\w]+)/i);
  if (spotify) return `https://open.spotify.com/embed/${spotify[1]}/${spotify[2]}`;
  if (/music\.apple\.com/i.test(url)) return url.replace("music.apple.com", "embed.music.apple.com");
  const list = /youtube\.com\/(playlist|embed)|youtu\.be/i.test(url) && url.match(/[?&]list=([\w-]+)/i);
  return list ? `https://www.youtube.com/embed/videoseries?list=${list[1]}` : null;
}

/** Every film and clip on the volume, once each, with a plain title. */
function videosOf(v: SessionVolumeDTO) {
  const all = [
    { url: v.featuredVideoUrl, title: `${v.title}, the film` },
    { url: v.teaserVideoUrl, title: `${v.title}, trailer` },
    ...v.videos.map((url, i) => ({ url, title: `${v.title}, video${v.videos.length > 1 ? ` ${i + 1}` : ""}` })),
    ...v.interviews.map((url, i) => ({ url, title: `${v.title}, interview${v.interviews.length > 1 ? ` ${i + 1}` : ""}` })),
  ];
  const seen = new Set<string>();
  return all.filter((x): x is { url: string; title: string } => {
    if (!x.url?.trim() || seen.has(x.url)) return false;
    seen.add(x.url);
    return true;
  });
}

function Text({ children }: { children: string }) {
  return (
    <div className="max-w-2xl space-y-5 text-lg leading-relaxed">
      {paragraphs(children).map((p, i) => <p key={i}>{p}</p>)}
    </div>
  );
}

export function SessionDetailView({
  volume: v,
  canApply,
  cast = [],
  others = [],
  url,
}: {
  volume: SessionVolumeDTO;
  canApply: boolean;
  cast?: CastMemberDTO[];
  others?: SessionVolumeDTO[];
  url: string;
}) {
  const { artwork, posterAlt, status } = volumeToItem(v);
  const facts = [
    ["Theme", v.theme], ["Genre", v.genre], ["Year", v.year], ["Shot on", v.sessionDate], ["Place", v.city || v.location],
    ["Running time", v.runtime], ["Creative director", v.creativeDirector], ["Mood", v.mood], ["Dress code", v.dressCode],
    ["Status", status],
  ].filter(([, value]) => value);
  const videos = videosOf(v);
  const photos = (srcs: string[], what: string) =>
    srcs.map((src, i) => ({ type: "image" as const, src, alt: `${v.title}, ${what} ${i + 1} of ${srcs.length}` }));
  const awards = cast.flatMap((m) => m.awards.map((a) => ({ ...a, winner: castDisplayName(m) })));
  const files = [
    ...(v.wardrobeGuide ? [{ url: v.wardrobeGuide, label: "Wardrobe guide" }] : []),
    ...(v.callSheet ? [{ url: v.callSheet, label: "Call sheet" }] : []),
    ...v.resources,
  ];
  const finished = v.status === "completed" || v.status === "archived";
  const applyHref = `/sessions/${v.slug}/apply`;

  return (
    <>
      <section className="pb-20 pt-32 md:pb-28 md:pt-40">
        <div className="gutter">
          <div className="container-wide">
            <Link href="/originals/sessions" className="inline-flex min-h-11 items-center text-fog hover:text-cream">← ÉLEVÉ Sessions, volume {v.volumeNumber}</Link>
            <h1 className="mt-4 font-display text-[clamp(4.2rem,15vw,19rem)] leading-[0.84] tracking-[-0.045em] text-balance">{v.title}</h1>
          </div>
        </div>
        {artwork.length > 0 ? (
          <div className="mt-10 flex snap-x gap-1.5 overflow-x-auto [scrollbar-width:none] md:mt-16 md:overflow-hidden [&::-webkit-scrollbar]:hidden">
            {artwork.map((src, i) => (
              <Image key={src} src={src} alt={i === 0 ? posterAlt : ""} width={1600} height={900} priority={i === 0} sizes="(max-width: 768px) 150vw, 80vw" className="h-[74vw] w-auto max-w-none shrink-0 snap-start md:h-[42vw]" />
            ))}
          </div>
        ) : null}
        <div className="gutter mt-10 md:mt-16">
          <div className="container-wide grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              {v.subtitle ? <p className="font-display text-3xl leading-tight md:text-5xl">{v.subtitle}</p> : null}
              <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
                {canApply ? <Link href={applyHref} className="inline-flex min-h-14 items-center bg-cream px-9 text-ink hover:bg-accent">Apply for this volume</Link> : null}
                <ShareActions title={v.title} url={url} />
              </div>
              {canApply && v.applicationDeadline ? <div className="mt-5"><SessionCountdown deadline={v.applicationDeadline} /></div> : null}
            </div>
            <dl className="border-t border-stone lg:col-span-5 lg:col-start-8">
              {facts.map(([k, value]) => (
                <div key={k} className="grid grid-cols-[9rem_1fr] border-b border-stone/60 py-3">
                  <dt className="text-fog">{k}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {v.synopsis ? (
        <section className="section-padding bg-accent text-ink">
          <div className="container-wide max-w-6xl! space-y-6">
            {paragraphs(v.synopsis).map((p, i) => <p key={i} className="font-display text-3xl leading-tight md:text-6xl md:leading-[1.05]">{p}</p>)}
          </div>
        </section>
      ) : null}

      {videos.length > 0 ? (
        <section id="watch" className="section-padding" aria-label="Watch">
          <div className="container-wide space-y-14">
            {videos.map((x) => <Player key={x.url} url={x.url} title={x.title} />)}
          </div>
        </section>
      ) : null}

      {v.gallery.length > 0 ? (
        <section id="gallery" className={`section-padding ${videos.length > 0 ? "pt-0!" : ""}`}>
          <div className="container-wide">
            <h2 className="display-lg mb-12 md:mb-20">Photographs</h2>
            <StillsWall items={photos(v.gallery, "photograph")} />
          </div>
        </section>
      ) : null}

      {cast.length > 0 ? (
        <section id="cast" className="section-padding bg-cream text-ink">
          <div className="container-wide">
            <h2 className="display-lg mb-12 md:mb-20">Who made it</h2>
            <CastWall
              people={cast.map((m) => ({
                key: m.id,
                name: castDisplayName(m),
                role: CAST_ROLE_LABELS[m.role],
                image: m.profilePhoto,
                ...(m.enableProfile && m.slug ? { href: `/talent/${m.slug}` } : { bio: m.bio, links: castLinks(m) }),
              }))}
            />
          </div>
        </section>
      ) : null}

      {v.btsGallery.length > 0 || v.productionNotes ? (
        <section id="bts" className="section-padding">
          <div className="container-wide">
            <h2 className="display-lg mb-12 md:mb-20">Behind the scenes</h2>
            {v.productionNotes ? <div className="mb-14"><Text>{v.productionNotes}</Text></div> : null}
            {v.btsGallery.length > 0 ? <StillsWall items={photos(v.btsGallery, "behind the scenes")} /> : null}
          </div>
        </section>
      ) : null}

      {v.creativeBrief || v.directorsNote ? <Row title="The idea"><Text>{v.creativeBrief || v.directorsNote}</Text></Row> : null}
      {v.inspirations.length > 0 ? <Row title="Inspired by"><Text>{v.inspirations.join("\n")}</Text></Row> : null}
      {v.colorPalette.length > 0 ? (
        <Row title="Colours">
          <div className="flex h-40">{v.colorPalette.map((c) => <div key={c} className="flex-1" style={{ backgroundColor: c }} role="img" aria-label={c} />)}</div>
        </Row>
      ) : null}
      {v.moodBoard.length > 0 ? (
        <section className="section-padding border-t border-stone/40">
          <div className="container-wide">
            <h2 className="display-lg mb-12 md:mb-20">Moodboard</h2>
            <StillsWall items={photos(v.moodBoard, "moodboard")} />
          </div>
        </section>
      ) : null}

      {awards.length > 0 ? (
        <Row title="Awards">
          <ul className="border-t border-stone">
            {awards.map((a, i) => (
              <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-6 border-b border-stone py-4">
                <span className="font-display text-2xl">{a.name}</span>
                <span>{[a.winner, a.year].filter(Boolean).join(", ")}</span>
                {a.reason ? <span className="mt-1 w-full text-fog">{a.reason}</span> : null}
              </li>
            ))}
          </ul>
        </Row>
      ) : null}

      {v.testimonials.length > 0 ? (
        <Row title="In their words">
          <div className="space-y-12">
            {v.testimonials.map((t, i) => (
              <figure key={i}>
                <blockquote className="font-display text-2xl leading-snug md:text-4xl">&ldquo;{t.quote}&rdquo;</blockquote>
                <figcaption className="mt-3 text-fog">{[t.name, t.role].filter(Boolean).join(", ")}</figcaption>
              </figure>
            ))}
          </div>
        </Row>
      ) : null}

      {v.audio.length > 0 || v.playlistUrl ? (
        <Row title="Sound">
          <div className="space-y-5">
            {v.audio.map((src) =>
              isDirectAudio(src) ? (
                // eslint-disable-next-line jsx-a11y/media-has-caption
                <audio key={src} src={src} controls className="w-full" />
              ) : (
                <a key={src} href={src} target="_blank" rel="noopener noreferrer" className="block underline underline-offset-4 break-all">{src}</a>
              )
            )}
            {v.playlistUrl ? (
              playlistEmbed(v.playlistUrl) ? (
                <iframe src={playlistEmbed(v.playlistUrl)!} title={`${v.title} soundtrack`} className="h-96 w-full" loading="lazy" allow="encrypted-media; clipboard-write; autoplay" />
              ) : (
                <a href={v.playlistUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">Open the playlist</a>
              )
            ) : null}
          </div>
        </Row>
      ) : null}

      {files.length > 0 ? (
        <Row title="Files">
          <ul className="border-t border-stone">
            {files.map((f) => (
              <li key={f.url} className="border-b border-stone">
                <a href={f.url} target="_blank" rel="noopener noreferrer" className="flex min-h-14 items-center text-lg break-words hover:text-accent">{f.label}</a>
              </li>
            ))}
          </ul>
        </Row>
      ) : null}

      {v.sponsors.length > 0 ? (
        <Row title="Made with">
          <ul className="flex flex-wrap items-center gap-x-12 gap-y-8">
            {v.sponsors.map((s, i) => {
              const mark = s.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.logo} alt={s.name} className="h-12 w-auto object-contain" />
              ) : (
                <span className="font-display text-2xl">{s.name}</span>
              );
              return <li key={i}>{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{mark}</a> : mark}</li>;
            })}
          </ul>
        </Row>
      ) : null}

      {v.faqs.length > 0 ? (
        <Row title="Questions">
          <div className="border-t border-stone">
            {v.faqs.map((faq, i) => (
              <details key={i} className="border-b border-stone py-5">
                <summary className="min-h-11 cursor-pointer font-display text-2xl break-words">{faq.question}</summary>
                <div className="mt-3"><Text>{faq.answer}</Text></div>
              </details>
            ))}
          </div>
        </Row>
      ) : null}

      {canApply ? (
        <Row title="Applications are open." tone="gold">
          <div id="apply">
            <p className="max-w-xl text-lg leading-relaxed">Applying for {v.title} is free. We choose the cast to fit the idea, not by follower count.</p>
            <Link href={applyHref} className="mt-8 inline-flex min-h-14 items-center bg-cream px-9">Apply for this volume</Link>
          </div>
        </Row>
      ) : !finished ? (
        <Row title="Applications">
          <p className="text-lg">{getSessionCtaMessage(v.status)}</p>
        </Row>
      ) : null}

      {others.length > 0 ? (
        <section className="border-t border-stone/40 pb-24 pt-16 md:pb-36 md:pt-24">
          <h2 className="gutter display-lg">{others.length === 1 ? "The other volume" : "More volumes"}</h2>
          {others.map((o) => <ProductionBillboard key={o.id} item={volumeToItem(o)} />)}
        </section>
      ) : null}
    </>
  );
}
