import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CreativeApplicationForm } from "@/components/forms/CreativeApplicationForm";
import { PageIntro, Row, TextLink } from "@/components/talent/PageParts";
import { formatDay, isCastingOpen } from "@/lib/productions";
import { getPublishedProduction } from "@/lib/productions-server";
import { buildPageMetadata } from "@/lib/seo/page-metadata";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ role?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const production = await getPublishedProduction((await params).slug);
  if (!production) return { title: "Casting Not Found" };
  return buildPageMetadata({
    title: `Casting: ${production.title}`,
    description: `Apply for a role in ${production.title}, an ÉLEVÉ production.`,
    path: `/casting/${production.slug}`,
    image: production.banner || production.poster,
  });
}

export default async function CastingCallPage({ params, searchParams }: Props) {
  const [{ slug }, { role }] = await Promise.all([params, searchParams]);
  const production = await getPublishedProduction(slug);
  if (!production) notFound();

  if (!isCastingOpen(production)) {
    return (
      <PageIntro title={`Casting for ${production.title} is closed.`}>
        <p>You can still join the talent network and be considered for future productions.</p>
        <p className="flex flex-wrap gap-x-8"><TextLink href="/talent/apply">Join the talent network</TextLink><TextLink href="/casting">See open casting</TextLink></p>
      </PageIntro>
    );
  }
  const { roles, deadline, notes } = production.casting;
  return (
    <>
      <PageIntro title={`Casting: ${production.title}`}>
        {production.logline && <p>{production.logline}</p>}
        {deadline && <p>Apply by {formatDay(deadline)}.</p>}
        <p><TextLink href={`/originals/${production.slug}`}>About the production</TextLink></p>
      </PageIntro>
      <Row title="Roles">
        <ul className="border-t border-stone">
          {roles.map((r) => (
            <li key={r.id} className="border-b border-stone py-5">
              <p className="font-display text-2xl">{r.title}</p>
              {r.description && <p className="mt-2 whitespace-pre-line text-fog">{r.description}</p>}
              {r.compensation && <p className="mt-2 text-sm text-cream-dim">Pay: {r.compensation}</p>}
            </li>
          ))}
        </ul>
        {notes && <p className="mt-6 whitespace-pre-line text-fog">{notes}</p>}
      </Row>
      <section className="section-padding border-t border-stone/40"><div className="container-wide">
        <CreativeApplicationForm type="casting" productionSlug={production.slug} roles={roles.map(({ id, title }) => ({ id, title }))} initialRole={typeof role === "string" ? role : ""} />
      </div></section>
    </>
  );
}
