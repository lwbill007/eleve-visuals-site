"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";

export function PlausibleAnalytics() {
  const domain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
  const pathname = usePathname();
  // An invitation address is a private key; it never goes to analytics.
  if (!domain || pathname?.startsWith("/invitation/")) return null;

  return (
    <Script
      defer
      data-domain={domain}
      src="https://plausible.io/js/script.tagged-events.js"
      strategy="afterInteractive"
    />
  );
}
