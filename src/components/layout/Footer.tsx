import Link from "next/link";
import { NAVIGATION } from "@/lib/types";
import type { NavigationConfig, NavLink, SiteConfig } from "@/lib/types";

interface FooterProps {
  siteConfig: SiteConfig;
  navigation?: NavigationConfig;
}

export function Footer({ siteConfig, navigation }: FooterProps) {
  const year = new Date().getFullYear();
  const footerLinks: NavLink[] = navigation?.footerLinks?.length
    ? navigation.footerLinks
    : [
        ...NAVIGATION,
        { label: "Contact", href: "/contact" },
        { label: "Book Your Experience", href: "/book" },
        { label: "Booking Terms", href: "/booking-terms" },
        { label: "Privacy", href: "/privacy" },
      ];
  // Links saved without a group share one column.
  const loose = footerLinks.filter((link) => !link.children?.length);
  const columns: NavLink[] = [
    ...footerLinks.filter((link) => link.children?.length),
    ...(loose.length ? [{ label: "More", href: "/", children: loose }] : []),
  ];
  const footerText = navigation?.footerText || siteConfig.tagline;
  const copyright =
    siteConfig.copyrightText || `© ${year} ${siteConfig.name}. All rights reserved.`;
  const hasVerifiedEmail = Boolean(siteConfig.email.trim());

  return (
    <footer className="border-t border-stone/30 bg-ink-soft">
      <div className="section-padding pb-10">
        <div className="container-wide">
          <div className="grid gap-12 md:grid-cols-12 md:gap-8">
            <div className="md:col-span-7">
              <Link href="/" className="font-display text-2xl text-cream">
                ÉLEVÉ
                <span className="ml-1 text-xs font-body tracking-[0.3em] text-fog uppercase">
                  Visuals
                </span>
              </Link>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-fog">{footerText}</p>
              <p className="mt-3 text-xs tracking-wide text-muted uppercase">
                {siteConfig.location}
              </p>
              <p className="mt-4 text-xs text-muted">
                Typical reply · {siteConfig.responseTime || "1–2 business days"} · Inquiry-first (no
                public checkout)
              </p>
            </div>

            <div className="md:col-span-5">
              <p className="label-caps mb-4">Connect</p>
              <ul className="space-y-1">
                {hasVerifiedEmail ? <li>
                  <a
                    href={`mailto:${siteConfig.email}`}
                    className="inline-flex min-h-11 items-center text-sm text-fog transition-colors hover:text-cream break-all"
                  >
                    {siteConfig.email}
                  </a>
                </li> : null}
                <li>
                  <a
                    href={siteConfig.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center text-sm text-fog transition-colors hover:text-cream"
                  >
                    @{siteConfig.instagram}
                  </a>
                </li>
                <li>
                  <Link
                    href="/contact"
                    className="inline-flex min-h-11 items-center text-sm text-fog transition-colors hover:text-cream"
                  >
                    Contact ÉLEVÉ
                  </Link>
                </li>
              </ul>

              <div className="mt-8 border-t border-stone/50 pt-5">
                <p className="text-sm text-cream-dim">Have a project worth building around?</p>
                <p className="mt-1 text-xs text-muted">
                  Share your vision — we reply {(siteConfig.responseTime || "within 1–2 business days").replace(/^W/, "w")}.
                </p>
                <Link
                  href="/book"
                  className="mt-3 inline-flex min-h-11 items-center text-xs tracking-[0.2em] text-accent uppercase link-underline"
                >
                  Start a Project →
                </Link>
              </div>
            </div>
          </div>

          <nav
            aria-label="Footer"
            className="mt-14 grid grid-cols-2 gap-x-6 gap-y-10 border-t border-stone/40 pt-10 lg:grid-cols-4"
          >
            {columns.map((column) => (
              <div key={column.label}>
                <p className="font-display text-xl text-cream">{column.label}</p>
                <ul className="mt-3">
                  {(column.children ?? []).map((item) => (
                    <li key={`${item.href}-${item.label}`}>
                      <Link
                        href={item.href}
                        className="inline-flex min-h-11 items-center text-sm text-fog transition-colors hover:text-cream"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-stone/20 pt-8 md:flex-row md:items-center">
            <p className="text-xs text-muted">{copyright}</p>
            <div className="flex flex-wrap gap-4 text-xs text-muted">
              <Link href="/about" className="hover:text-cream">
                About
              </Link>
              <Link href="/booking-terms" className="hover:text-cream">
                Booking Terms
              </Link>
              <Link href="/privacy" className="hover:text-cream">
                Privacy
              </Link>
              <span>Photography & film by {siteConfig.creator}</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
