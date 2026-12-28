import type { Metadata } from "next";
import Link from "next/link";
import { getAlumniDirectory } from "@/lib/cast-server";
import { CastWall } from "@/components/sessions/CastWall";
import { PageIntro } from "@/components/talent/PageParts";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const { buildPageMetadata } = await import("@/lib/seo/page-metadata");
  return buildPageMetadata({
    title: "ÉLEVÉ Alumni",
    description:
      "The growing creative network behind ÉLEVÉ Sessions — photographers, models, stylists, and artists cast across every Volume.",
    path: "/alumni",
  });
}

export default async function AlumniPage() {
  const alumni = await getAlumniDirectory().catch(() => []);

  return (
    <>
      <PageIntro title="Alumni">
        <p>The photographers, models, stylists and artists who have been part of an ÉLEVÉ Sessions volume.</p>
      </PageIntro>
      <section className="section-padding bg-cream text-ink">
        <div className="container-wide">
          {alumni.length === 0 ? (
            <>
              <p className="display-lg max-w-3xl">Names appear here as each volume wraps.</p>
              <Link href="/originals/sessions" className="mt-10 inline-flex min-h-14 items-center bg-ink px-9 text-cream">See the volumes</Link>
            </>
          ) : (
            <CastWall
              people={alumni.map((p) => ({
                key: p.slug || p.name,
                name: p.name,
                role: p.role,
                image: p.image,
                bio: p.volumes.join(", "),
                href: p.profileEnabled && p.slug ? `/talent/${p.slug}` : undefined,
              }))}
            />
          )}
        </div>
      </section>
    </>
  );
}
