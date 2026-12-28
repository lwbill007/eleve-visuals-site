import type { Metadata } from "next";
import Link from "next/link";
import { ProductionPoster } from "@/components/originals/ProductionPoster";
import { PageIntro, Row, TextLink } from "@/components/talent/PageParts";
import { getOpenCalls } from "@/lib/productions-server";
import { buildPageMetadata } from "@/lib/seo/page-metadata";
import { formatDay } from "@/lib/productions";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({ title: "Open Casting", description: "Open casting calls for ÉLEVÉ productions. Free to apply.", path: "/casting" });
}

export default async function CastingPage() {
  const calls = await getOpenCalls();
  return (
    <>
      <PageIntro title="Open casting">
        <p>{calls.length > 0 ? "These productions are casting now. Applying is free and does not guarantee a role." : "No roles are open right now. New casting calls are posted here."}</p>
        {calls.length === 0 && <p><TextLink href="/talent/apply">Join the talent network to be considered for future productions</TextLink></p>}
      </PageIntro>
      {calls.length > 0 && (
        <section className="section-padding pt-0!">
          <ul className="container-wide border-t border-stone">
            {calls.map((call) => (
              <li key={call.key} className="border-b border-stone">
                <Link href={call.href} className="group grid gap-6 py-8 sm:grid-cols-[9rem_1fr_auto] sm:items-center">
                  <span className="block w-36"><ProductionPoster src={call.poster} alt="" title="" sizes="144px" /></span>
                  <span>
                    <span className="block text-sm text-fog">{call.kind}</span>
                    <span className="mt-1 block font-display text-4xl group-hover:text-accent">{call.title}</span>
                    {call.line && <span className="mt-2 block text-fog">{call.line}</span>}
                    {call.roles.length > 0 && <span className="mt-2 block text-sm text-cream-dim">{call.roles.join(", ")}</span>}
                    {call.deadline && <span className="mt-2 block text-sm text-accent">Apply by {formatDay(call.deadline)}</span>}
                  </span>
                  <span className="text-cream underline decoration-accent underline-offset-8">Apply</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {calls.length > 0 && (
        <Row title="Not the right role?" tone="light">
          <p className="body-lg">The talent network is separate from casting calls. Join once and we can consider you for later productions.</p>
          <p className="mt-4"><TextLink href="/talent">About the talent network</TextLink></p>
        </Row>
      )}
    </>
  );
}
