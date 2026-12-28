import type { Metadata } from "next";
import { PageIntro, Row, TextLink } from "@/components/talent/PageParts";
import { Button } from "@/components/ui/Button";
import { TALENT_DEPARTMENTS } from "@/lib/creative-applications";
import { getOpenCalls } from "@/lib/productions-server";
import { buildPageMetadata } from "@/lib/seo/page-metadata";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "ÉLEVÉ Talent",
    description: "Join the ÉLEVÉ talent network: actors, models, performers, crew, stylists, editors and more. Free to apply, for future ÉLEVÉ productions.",
    path: "/talent",
  });
}

export default async function TalentPage() {
  const calls = await getOpenCalls().catch(() => []);
  return (
    <>
      <PageIntro title="Find your place at ÉLEVÉ.">
        <p>The talent network is how we find people for ÉLEVÉ productions. You can apply at any time, even when nothing is casting.</p>
        <p className="pt-3"><Button variant="primary" size="lg" href="/talent/apply">Join the talent network</Button></p>
      </PageIntro>
      <Row title="Who we look for">
        <dl className="border-t border-stone">
          {TALENT_DEPARTMENTS.map((d) => (
            <div key={d.department} className="grid gap-1 border-b border-stone py-4 sm:grid-cols-[12rem_1fr]">
              <dt className="font-display text-2xl">{d.department}</dt>
              <dd className="text-fog sm:pt-1.5">{d.roles.join(", ")}</dd>
            </div>
          ))}
        </dl>
      </Row>
      <Row title="What to expect" tone="light">
        <div className="body-lg space-y-4">
          <p>Applying is free. We read every application, and we contact you if you fit a future production.</p>
          <p>Joining the network does not guarantee placement. You can ask us to update or delete your information at any time.</p>
        </div>
      </Row>
      <Row title="Casting now" tone="gold">
        <p className="body-lg">
          {calls.length > 0 ? `${calls.length} ${calls.length === 1 ? "production has" : "productions have"} open casting.` : "No roles are open right now. Applications to the network stay on file for the next one."}
        </p>
        <p className="mt-4 flex flex-wrap gap-x-8">
          <TextLink href="/casting">See casting</TextLink>
          <TextLink href="/alumni">Meet the alumni</TextLink>
          <TextLink href="/muse">About the Muse Program</TextLink>
        </p>
      </Row>
    </>
  );
}
