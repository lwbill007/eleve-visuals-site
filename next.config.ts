import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  {
    key: "Content-Security-Policy-Report-Only",
    value: [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "frame-ancestors 'self'",
      "form-action 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com https://www.googletagmanager.com https://plausible.io",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' https: wss:",
      "frame-src 'self' https://challenges.cloudflare.com https://www.youtube.com https://player.vimeo.com",
      "media-src 'self' blob: https:",
      "worker-src 'self' blob:",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.public.blob.vercel-storage.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
        pathname: "/**",
      },
    ],
  },
  // Sessions became a series inside ÉLEVÉ Originals. /sessions/<volume>/apply and /sessions/experience still live here.
  async redirects() {
    return [
      { source: "/sessions", destination: "/originals/sessions", permanent: true },
      { source: "/sessions/cast/:slug", destination: "/talent/:slug", permanent: true },
      { source: "/sessions/:slug((?!apply$|experience$|cast$)[^/]+)", destination: "/originals/:slug", permanent: true },
      // Admin pages removed in the simpler admin; saved bookmarks land on Home.
      { source: "/admin/:old(briefing|opportunities|risks|leaks|workboard|marketing|website|reports|memory|research|timeline|bookings-ai|qa|automations|ai-operations|ai-health|content-hub|referrals|sponsorship|assistant|insights|intelligence)", destination: "/admin", permanent: false },
      { source: "/admin/sessions-hub", destination: "/admin/sessions", permanent: false },
      { source: "/admin/payments", destination: "/admin/financial", permanent: false },
      { source: "/admin/forms", destination: "/admin/pages", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
