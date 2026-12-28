import type { Metadata } from "next";
import { PageIntro, Row, TextLink } from "@/components/talent/PageParts";
import { Button } from "@/components/ui/Button";
import { MUSE_PATHS } from "@/lib/creative-applications";
import { buildPageMetadata } from "@/lib/seo/page-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({ title: "ÉLEVÉ Muse", description: "The ÉLEVÉ Muse Program: a selective group of people we build with consistently.", path: "/muse" });
}

export default function MusePage() {
  return (
    <>
      <PageIntro title="Build with us consistently.">
        <p>A Muse is someone we make work with again and again, not once. The program is selective and separate from casting.</p>
        <p className="pt-3"><Button variant="primary" size="lg" href="/muse/apply">Apply to become a Muse</Button></p>
      </PageIntro>
      <Row title="Four ways in">
        <ul className="border-t border-stone">
          {MUSE_PATHS.map((path) => <li key={path} className="border-b border-stone py-5 font-display text-[clamp(2rem,4vw,3.4rem)] leading-none">{path}</li>)}
        </ul>
      </Row>
      <Row title="How it works" tone="light">
        <ol className="border-t border-stone">
          {[
            ["We review your application", "Every application is read personally."],
            ["We agree a period and a goal", "Each collaboration has a start, an end and something specific we want to make."],
            ["We shoot regularly", "Shoots are planned ahead across the period."],
            ["We decide what is next", "At the end we renew together or finish well."],
          ].map(([title, body]) => (
            <li key={title} className="border-b border-stone py-5">
              <p className="font-display text-2xl">{title}</p>
              <p className="mt-1 text-fog">{body}</p>
            </li>
          ))}
        </ol>
      </Row>
      <Row title="Muse and casting are separate" tone="gold">
        <p className="body-lg">Being a Muse does not guarantee casting in a production. To be considered for roles, join the talent network as well.</p>
        <p className="mt-4"><TextLink href="/talent/apply">Join the talent network</TextLink></p>
      </Row>
    </>
  );
}
