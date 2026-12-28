import type { Metadata } from "next";
import Link from "next/link";
import { getAllSessionVolumes } from "@/lib/session-volumes";
import { countAcceptedApplicationsByVolume, isSessionApplyOpen } from "@/lib/session-application-server";
import { getFeaturedAlumni } from "@/lib/cast-server";
import { volumeToItem } from "@/lib/productions";
import { buildPageMetadata } from "@/lib/seo/page-metadata";
import { ProductionBillboard } from "@/components/originals/ProductionBillboard";
import { CastWall } from "@/components/sessions/CastWall";
import { StillsWall } from "@/components/sessions/StillsWall";
import { ApplyDock } from "@/components/sessions/ApplyDock";
import type { SessionVolumeDTO } from "@/lib/types";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "ÉLEVÉ Sessions",
    description: "ÉLEVÉ Sessions, a series inside ÉLEVÉ Originals. Watch and browse every published volume.",
    path: "/originals/sessions",
  });
}

/** The volume taking applications now, if one has places left. */
async function openVolume(volumes: SessionVolumeDTO[]) {
  const open = volumes.find(isSessionApplyOpen);
  if (!open) return null;
  const max = open.applicationSettings.maxCapacity;
  if (max == null) return { volume: open, spots: null };
  const spots = max - ((await countAcceptedApplicationsByVolume([open.id])).get(open.id) ?? 0);
  return spots > 0 ? { volume: open, spots } : null;
}

export default async function SessionsPage() {
  const [all, people] = await Promise.all([getAllSessionVolumes(), getFeaturedAlumni().catch(() => [])]);
  const volumes = [...all].sort((a, b) => b.volumeNumber - a.volumeNumber);
  const open = await openVolume(volumes);
  const photos = volumes
    .flatMap((v) => v.gallery.map((src) => ({ type: "image" as const, src, alt: `Photograph from ${v.title}` })))
    .slice(0, 16);

  return (
    <>
      <section className="gutter pt-36 md:pt-44">
        <div className="container-wide">
          <Link href="/originals" className="inline-flex min-h-11 items-center text-fog hover:text-cream">← ÉLEVÉ Originals</Link>
          <h1 className="mt-4 font-display text-[clamp(4.6rem,19vw,25rem)] leading-[0.84] tracking-[-0.05em]">Sessions</h1>
          <p className="mt-10 max-w-2xl text-lg leading-relaxed text-fog md:text-xl">
            A series inside ÉLEVÉ Originals. Each volume takes one idea and gives it a cast, a wardrobe, a set and a day in front of the camera.
          </p>
          {open ? (
            <Link href={`/sessions/${open.volume.slug}/apply`} className="mt-10 inline-flex min-h-14 items-center bg-cream px-9 text-ink hover:bg-accent">Apply for {open.volume.title}</Link>
          ) : null}
        </div>
      </section>

      <section className="pb-24 pt-6 md:pb-36">
        <h2 className="sr-only">Volumes</h2>
        {volumes.length > 0 ? (
          volumes.map((v) => <ProductionBillboard key={v.id} item={volumeToItem(v)} />)
        ) : (
          <p className="gutter mt-14 text-lg">The first volume will appear here when it is ready to be seen.</p>
        )}
      </section>

      {photos.length > 0 ? (
        <section className="section-padding bg-cream text-ink">
          <div className="container-wide">
            <h2 className="display-lg mb-12 md:mb-20">Photographs from the series</h2>
            <StillsWall items={photos} />
          </div>
        </section>
      ) : null}

      {people.length > 0 ? (
        <section className="section-padding bg-accent text-ink">
          <div className="container-wide">
            <div className="mb-12 flex flex-wrap items-end justify-between gap-6 md:mb-20">
              <h2 className="display-lg">The people in it</h2>
              <Link href="/alumni" className="inline-flex min-h-11 items-center underline underline-offset-8 hover:no-underline">See all alumni</Link>
            </div>
            <CastWall
              people={people.map((p) => ({ key: `${p.slug}-${p.volume}`, name: p.name, role: p.role, image: p.image, href: p.profileEnabled && p.slug ? `/talent/${p.slug}` : undefined }))}
            />
          </div>
        </section>
      ) : null}

      <section className="section-padding">
        <div className="container-wide grid gap-8 md:grid-cols-2">
          <h2 className="display-lg">Be in the next production.</h2>
          <div>
            <p className="max-w-xl text-lg leading-relaxed text-fog">
              {open ? `${open.volume.title} is taking applications now. Applying is free.` : "Sessions is not taking applications right now. The talent network is open all the time, and it is where we look first when we cast."}
            </p>
            <Link href={open ? `/sessions/${open.volume.slug}/apply` : "/talent"} className="mt-8 inline-flex min-h-14 items-center bg-cream px-9 text-ink hover:bg-accent">
              {open ? `Apply for ${open.volume.title}` : "Join the talent network"}
            </Link>
          </div>
        </div>
      </section>

      {open ? <ApplyDock slug={open.volume.slug} volumeNumber={open.volume.volumeNumber} spotsRemaining={open.spots} /> : null}
    </>
  );
}
