import type { Metadata } from "next";
import { BookingForm } from "@/components/forms/BookingForm";
import { BookingHero } from "@/components/booking/BookingHero";
import { getBookingOptions, getFeaturedTestimonials, getPageCopy, getSiteConfig } from "@/lib/content";
import { buildPageMetadata, siteResponseTime } from "@/lib/seo/page-metadata";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteConfig();
  const reply = siteResponseTime(site);
  return buildPageMetadata({
    title: "Start a Project",
    description: `Start an ÉLEVÉ Visuals inquiry in four short steps. Photography, film, and creative direction — Northern California. Reply ${reply}. No public checkout — payment happens via a private link after booking.`,
    path: "/book",
  });
}

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ package?: string }>;
}) {
  const requestedPackageId = (await searchParams).package ?? "";
  const [bookingOptions, pageCopy, site, testimonials] = await Promise.all([
    getBookingOptions(),
    getPageCopy(),
    getSiteConfig(),
    getFeaturedTestimonials(),
  ]);
  const responseTime = siteResponseTime(site);
  const testimonial = testimonials[0] ?? null;

  return (
    <>
      <BookingHero
        headline={pageCopy.bookPage.headline}
        subheadline={pageCopy.bookPage.subheadline}
        notes={pageCopy.bookPage.notes}
      />

      <section className="theme-light section-padding bg-ink text-cream">
        <div className="container-wide">
          <BookingForm
            bookingOptions={bookingOptions}
            bookPage={pageCopy.bookPage}
            responseTime={responseTime}
            initialPackageId={requestedPackageId}
          />
        </div>
      </section>

      {testimonial ? (
        <section className="section-padding bg-accent text-ink">
          <figure className="container-wide">
            <blockquote className="max-w-5xl font-display text-3xl leading-tight md:text-5xl">&ldquo;{testimonial.quote}&rdquo;</blockquote>
            <figcaption className="mt-6 text-lg">
              {testimonial.name}
              {testimonial.role ? `, ${testimonial.role}` : ""}
            </figcaption>
          </figure>
        </section>
      ) : null}
    </>
  );
}
