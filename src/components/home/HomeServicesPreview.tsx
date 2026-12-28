"use client";

import Image from "next/image";
import Link from "next/link";
import type { ServiceDTO } from "@/lib/types";
import { trackEngagement } from "@/lib/analytics-client";
import { SERVICE_STARTING_PRICE_TEXT } from "@/lib/pricing-config";

/** Each paid service on its own line, with its real starting price. */
export function HomeServicesPreview({ services }: { services: ServiceDTO[] }) {
  if (services.length === 0) return null;

  return (
    <section className="border-t border-stone bg-ink" aria-labelledby="home-services">
      <div className="flex flex-wrap items-end justify-between gap-6 px-5 pb-10 pt-20 md:px-8 md:pb-14 md:pt-28 lg:px-12">
        <h2 id="home-services" className="font-display text-[clamp(2.6rem,5vw,5.5rem)] leading-[0.95] tracking-[-0.03em]">Hire the studio</h2>
        <Link
          href="/pricing"
          onClick={() => trackEngagement({ event: "cta_click", path: "/", label: "home_services_all" })}
          className="inline-flex min-h-11 items-center underline decoration-accent underline-offset-8 hover:text-accent"
        >
          See packages and prices
        </Link>
      </div>
      <ul>
        {services.map((service) => {
          const image = service.bannerImage || service.thumbnailImage || service.image;
          return (
            <li key={service.id} className="border-t border-stone">
              <Link
                href={`/services#${service.slug}`}
                onClick={() => trackEngagement({ event: "cta_click", path: "/", label: `home_service_${service.slug}` })}
                className="group grid grid-cols-[1fr_6rem] items-center gap-5 px-5 py-5 transition-colors hover:bg-cream hover:text-ink md:grid-cols-[7fr_4fr_10rem] md:gap-8 md:px-8 lg:px-12"
              >
                <span className="font-display text-[clamp(2.3rem,6.6vw,8rem)] leading-[0.92] tracking-[-0.04em]">{service.title}</span>
                <span className="col-start-1 md:col-start-2">
                  <span className="block text-fog group-hover:text-ink/70">{service.tagline || service.description}</span>
                  {SERVICE_STARTING_PRICE_TEXT[service.slug] && <span className="mt-1 block">{SERVICE_STARTING_PRICE_TEXT[service.slug]}</span>}
                </span>
                <span className="relative col-start-2 row-span-2 row-start-1 block aspect-[4/5] overflow-hidden bg-charcoal md:col-start-3 md:row-span-1">
                  {image && <Image src={image} alt={service.imageAlt || service.title} fill loading="lazy" className="object-cover object-top" sizes="160px" />}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
