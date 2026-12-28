import { z } from "zod";
import { resolveSessionPosterImage } from "@/lib/session-volume";
import type { SessionVolumeDTO, SessionVolumeStatus } from "@/lib/types";

/** ÉLEVÉ Originals library. Stored as one validated list in SiteContent, so it needs no migration. */
export const PRODUCTION_CATEGORIES = [
  "Short film", "Feature film", "Documentary", "Editorial photography", "Fashion film", "Creative portraits",
  "Music visual", "Web series", "Experimental", "ÉLEVÉ Sessions",
] as const;
export type ProductionCategory = (typeof PRODUCTION_CATEGORIES)[number];

export const PRODUCTION_STATUSES = [
  "In development", "Casting", "Pre-production", "In production", "Post-production", "Coming soon", "Released", "Archived",
] as const;
export type ProductionStatus = (typeof PRODUCTION_STATUSES)[number];

const RESERVED_SLUGS = new Set(["sessions", "apply", "cast", "experience"]);
const str = (max: number) => z.string().trim().max(max).default("");
const media = z.string().trim().max(1000).refine((v) => !v || /^(https?:\/\/|\/)/i.test(v), "Use a full link").default("");
const nullableMedia = media.nullable().default(null).transform((v) => v || null);

export const productionSchema = z.object({
  id: z.string().min(1).max(80),
  slug: z
    .string().trim().max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes")
    .refine((v) => !RESERVED_SLUGS.has(v), "That web address is already in use"),
  title: z.string().trim().min(1, "Title is required").max(160),
  category: z.enum(PRODUCTION_CATEGORIES),
  status: z.enum(PRODUCTION_STATUSES),
  logline: str(300),
  synopsis: str(6000),
  genre: str(120),
  releaseDate: str(60),
  runtime: str(60),
  poster: nullableMedia,
  posterAlt: str(300),
  banner: nullableMedia,
  trailerUrl: media,
  filmUrl: media,
  cast: z.array(z.object({ name: z.string().trim().min(1).max(120), role: str(120), profileSlug: str(100) })).max(200).default([]),
  credits: z.array(z.object({ name: z.string().trim().min(1).max(160), role: str(120), profileSlug: str(100) })).max(200).default([]),
  gallery: z.array(media).max(100).default([]),
  bts: z.array(media).max(100).default([]),
  related: z.array(z.string().max(100)).max(12).default([]),
  casting: z
    .object({
      open: z.boolean().default(false),
      deadline: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date").or(z.literal("")).default(""),
      notes: str(3000),
      roles: z
        .array(z.object({ id: z.string().min(1).max(80), title: z.string().trim().min(1).max(160), description: str(1500), compensation: str(200) }))
        .max(60).default([]),
    })
    .default({}),
  featured: z.boolean().default(false),
  published: z.boolean().default(false),
});
export type Production = z.output<typeof productionSchema>;

export const productionListSchema = z.array(productionSchema).max(300).superRefine((list, ctx) => {
  const seen = new Set<string>();
  list.forEach((p, i) => {
    if (seen.has(p.slug)) ctx.addIssue({ code: "custom", path: [i, "slug"], message: `Two productions use the address "${p.slug}"` });
    seen.add(p.slug);
  });
});

/** Read path: keep every valid record; one bad record never takes the library down. */
export function parseStoredProductions(value: unknown): Production[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const parsed = productionSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Casting closes at the end of the deadline day, Pacific time. */
export function isCastingOpen(p: Pick<Production, "published" | "casting">, now = new Date()): boolean {
  if (!p.published || !p.casting.open || p.casting.roles.length === 0) return false;
  if (!p.casting.deadline) return true;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(now);
  return today <= p.casting.deadline;
}

const VOLUME_STATUS: Record<SessionVolumeStatus, ProductionStatus> = {
  draft: "In development",
  coming_soon: "Coming soon",
  applications_open: "Casting",
  applications_closed: "Pre-production",
  sold_out: "Pre-production",
  completed: "Released",
  archived: "Archived",
};

/** One card in the library, whether it came from Originals or from the Sessions series. */
export interface LibraryItem {
  slug: string;
  title: string;
  category: ProductionCategory;
  status: ProductionStatus;
  line: string;
  poster: string | null;
  posterAlt: string;
  /** Wide and tall artwork, whichever exist, without repeats. */
  artwork: string[];
  /** Photographs from the production itself. */
  stills: string[];
  meta: string;
  featured: boolean;
}

const images = (...urls: (string | null | undefined)[]) => [...new Set(urls.filter((u): u is string => Boolean(u)))];

export function productionToItem(p: Production): LibraryItem {
  return {
    slug: p.slug, title: p.title, category: p.category, status: p.status, line: p.logline || p.synopsis.split("\n")[0].slice(0, 200),
    poster: p.poster || p.banner, posterAlt: p.posterAlt || p.title, artwork: images(p.poster, p.banner), stills: p.gallery, meta: [p.category, p.releaseDate].filter(Boolean).join(" · "), featured: p.featured,
  };
}

export function volumeToItem(v: SessionVolumeDTO): LibraryItem {
  return {
    slug: v.slug, title: v.title, category: "ÉLEVÉ Sessions", status: VOLUME_STATUS[v.status], line: v.subtitle || v.synopsis.split("\n")[0].slice(0, 200),
    poster: resolveSessionPosterImage(v), posterAlt: v.posterImageAlt || v.title, artwork: images(v.posterImage, v.bannerImage), stills: v.gallery, meta: [`ÉLEVÉ Sessions, Vol. ${v.volumeNumber}`, v.year].filter(Boolean).join(" · "),
    featured: v.featured,
  };
}

export function blankProduction(id: string): Production {
  return productionSchema.parse({ id, slug: `untitled-${id.slice(0, 6).toLowerCase()}`, title: "Untitled", category: "Short film", status: "In development" });
}

/** "2027-02-01" as "February 1, 2027", without shifting the day by time zone. */
export function formatDay(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" });
}
