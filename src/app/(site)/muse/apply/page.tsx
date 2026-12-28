import type { Metadata } from "next";
import { CreativeApplicationForm } from "@/components/forms/CreativeApplicationForm";
import { PageIntro } from "@/components/talent/PageParts";
import { buildPageMetadata } from "@/lib/seo/page-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({ title: "Apply to Become a Muse", description: "Apply to the ÉLEVÉ Muse Program.", path: "/muse/apply" });
}

export default function MuseApplyPage() {
  return (
    <>
      <PageIntro title="Become a Muse">
        <p>Tell us who you are and what you would like us to make together over time.</p>
      </PageIntro>
      <section className="section-padding pt-0!"><div className="container-wide"><CreativeApplicationForm type="muse" /></div></section>
    </>
  );
}
