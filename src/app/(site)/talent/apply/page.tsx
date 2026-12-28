import type { Metadata } from "next";
import { CreativeApplicationForm } from "@/components/forms/CreativeApplicationForm";
import { PageIntro } from "@/components/talent/PageParts";
import { buildPageMetadata } from "@/lib/seo/page-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({ title: "Join the Talent Network", description: "Apply to the ÉLEVÉ talent network for future productions. Free to apply.", path: "/talent/apply" });
}

export default function TalentApplyPage() {
  return (
    <>
      <PageIntro title="Join our talent network">
        <p>Apply for future productions. It is free, and applying does not guarantee placement.</p>
      </PageIntro>
      <section className="section-padding pt-0!"><div className="container-wide"><CreativeApplicationForm type="talent" /></div></section>
    </>
  );
}
