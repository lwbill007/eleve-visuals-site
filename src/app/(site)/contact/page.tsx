import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/forms/ContactForm";
import { FAQ } from "@/components/sections/FAQ";
import { JsonLd } from "@/components/seo/JsonLd";
import { TrustSnippet } from "@/components/marketing/TrustSnippet";
import { getContactPage, getFaqItems, getFeaturedTestimonials, getSiteConfig } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo/page-metadata";
import { buildBreadcrumbSchema, buildFaqSchema } from "@/lib/seo/structured-data";

export async function generateMetadata(): Promise<Metadata> {
  const contact = await getContactPage();
  return buildPageMetadata({
    title: "Contact",
    description:
      contact.subheadline ||
      "Get in touch with ÉLEVÉ Visuals for photography, videography, and creative direction inquiries.",
    path: "/contact",
  });
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-ink/30 py-4 sm:grid-cols-[10rem_1fr] sm:items-baseline">
      <dt>{label}</dt>
      <dd className="min-w-0 font-display text-2xl leading-snug">{children}</dd>
    </div>
  );
}

export default async function ContactPage() {
  const [siteConfig, contactPage, faqItems, testimonials] = await Promise.all([
    getSiteConfig(),
    getContactPage(),
    getFaqItems(),
    getFeaturedTestimonials(),
  ]);
  const testimonial = testimonials[0] ?? null;

  const schemas = [
    buildBreadcrumbSchema(siteConfig, [
      { name: "Home", path: "/" },
      { name: "Contact", path: "/contact" },
    ]),
    buildFaqSchema(faqItems),
  ].filter(Boolean) as Record<string, unknown>[];

  return (
    <>
      <JsonLd data={schemas} />
      <section className="grid lg:grid-cols-2">
        <div className="gutter flex flex-col justify-between gap-16 bg-accent pb-16 pt-36 text-ink md:pt-44">
          <div>
            <h1 className="display-lg">{contactPage.headline}</h1>
            {contactPage.subheadline && <p className="mt-7 max-w-md text-lg leading-relaxed">{contactPage.subheadline}</p>}
          </div>
          <dl className="border-t border-ink">
            {siteConfig.email ? (
              <Detail label="Email"><a href={`mailto:${siteConfig.email}`} className="break-words underline underline-offset-8 hover:no-underline">{siteConfig.email}</a></Detail>
            ) : null}
            <Detail label="Instagram">
              <a href={siteConfig.instagramUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-8 hover:no-underline">@{siteConfig.instagram}</a>
            </Detail>
            <Detail label="Service area">{siteConfig.serviceArea}</Detail>
            <Detail label="Response time">{siteConfig.responseTime}</Detail>
            {contactPage.calendarUrl && (
              <Detail label="Schedule a call">
                <a href={contactPage.calendarUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-8 hover:no-underline">Book a time</a>
              </Detail>
            )}
          </dl>
        </div>
        <div className="gutter py-16 md:py-24 lg:pt-44">
          <div className="max-w-2xl">
            <h2 className="mb-8 font-display text-4xl md:text-5xl">Send a message</h2>
            <ContactForm responseTime={siteConfig.responseTime} />
            <p className="mt-12 border-t border-stone pt-6 leading-relaxed text-fog">
              {contactPage.formNote}{" "}
              <Link href={contactPage.bookingLink} className="text-cream underline decoration-accent underline-offset-4 hover:text-accent">Start a project</Link>
            </p>
            {testimonial && <div className="mt-10"><TrustSnippet testimonial={testimonial} /></div>}
          </div>
        </div>
      </section>

      <FAQ items={faqItems} />
    </>
  );
}
