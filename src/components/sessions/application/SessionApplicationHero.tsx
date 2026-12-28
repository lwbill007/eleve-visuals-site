import Image from "next/image";
import Link from "next/link";
import type { SessionVolumeDTO } from "@/lib/types";
import { resolveSessionPosterImage } from "@/lib/session-volume";
import { SessionCountdown } from "@/components/sessions/SessionCountdown";

export function SessionApplicationHero({ volume }: { volume: SessionVolumeDTO }) {
  const poster = resolveSessionPosterImage(volume);
  const facts = [["Date", volume.sessionDate], ["Place", volume.city || volume.location], ["People", volume.capacity]].filter(([, v]) => v);
  return (
    <section className="gutter pb-16 pt-32 md:pb-24 md:pt-40">
      <div className="container-wide grid gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-8 lg:self-end">
          <Link href={`/originals/${volume.slug}`} className="inline-flex min-h-11 items-center text-fog hover:text-cream">← About {volume.title}</Link>
          <h1 className="display-xl mt-4">Apply for {volume.title}</h1>
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-fog md:text-xl">
            Applying is free. We choose people for their creativity, how they work with others and how well they fit the
            idea, not for their follower count.
          </p>
          <dl className="mt-10 max-w-xl border-t border-stone">
            {facts.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[8rem_1fr] border-b border-stone/60 py-3">
                <dt className="text-fog">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {volume.applicationDeadline ? <div className="mt-5"><SessionCountdown deadline={volume.applicationDeadline} /></div> : null}
        </div>
        {poster ? (
          <div className="hidden lg:col-span-4 lg:block">
            <Image src={poster} alt={volume.posterImageAlt || `${volume.title} poster`} width={900} height={1350} sizes="33vw" className="h-auto w-full" />
          </div>
        ) : null}
      </div>
    </section>
  );
}
