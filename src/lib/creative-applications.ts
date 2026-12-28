import { z } from "zod";

/**
 * The three creative intakes. Each is its own Submission.type, so it has its own form,
 * confirmation, admin list and statuses. Client bookings ("booking") and Sessions volume
 * applications ("session") keep their existing systems.
 */
export const CREATIVE_TYPES = ["talent", "casting", "muse"] as const;
export type CreativeType = (typeof CREATIVE_TYPES)[number];

export function isCreativeType(value: unknown): value is CreativeType {
  return (CREATIVE_TYPES as readonly unknown[]).includes(value);
}

export const TALENT_DEPARTMENTS: { department: string; roles: string[] }[] = [
  { department: "Acting", roles: ["Lead actor", "Supporting actor", "Background actor", "Voice actor"] },
  { department: "Modeling", roles: ["Editorial model", "Fashion model", "Lifestyle model", "Commercial model"] },
  { department: "Performance", roles: ["Dancer", "Musician", "Spoken-word artist"] },
  { department: "Camera", roles: ["Photographer", "Cinematographer", "Camera assistant"] },
  { department: "Art", roles: ["Graphic designer", "Production designer", "Set designer"] },
  { department: "Wardrobe", roles: ["Stylist", "Fashion designer", "Costume designer"] },
  { department: "Beauty", roles: ["Makeup artist", "Hairstylist"] },
  { department: "Audio", roles: ["Sound designer", "Composer", "Audio engineer"] },
  { department: "Production", roles: ["Producer", "Writer", "Director", "Production assistant"] },
  { department: "Post-production", roles: ["Editor", "Colorist", "Visual effects artist"] },
];
export const TALENT_ROLES = TALENT_DEPARTMENTS.flatMap((d) => d.roles);

export function departmentForRole(role: string): string {
  return TALENT_DEPARTMENTS.find((d) => d.roles.includes(role))?.department ?? "";
}

export const EXPERIENCE_OPTIONS = ["New to this", "Some experience", "Experienced", "Professional"];
export const TRAVEL_OPTIONS = ["Local only", "Within Northern California", "Anywhere in California", "Willing to travel further"];
export const COMPENSATION_OPTIONS = ["Paid work only", "Paid or portfolio trade", "Depends on the project"];
export const AVAILABILITY_OPTIONS = ["Weekdays", "Weeknights", "Weekends", "Flexible"];
export const INTEREST_OPTIONS = [
  "Short films", "Feature films", "Documentaries", "Editorial photography", "Fashion films",
  "Creative portraits", "Music visuals", "Web series", "Experimental productions",
];
export const MUSE_PATHS = ["Signature Muse", "Resident Model", "Artist", "Inner Circle"];

const text = (max: number) => z.string().trim().max(max).optional().or(z.literal("")).transform((v) => v ?? "");
const url = z
  .string().trim().max(500).optional().or(z.literal(""))
  .refine((v) => !v || /^https?:\/\/[^\s.]+\.\S+$/i.test(v), "Enter a full link starting with https://")
  .transform((v) => v ?? "");
const choice = (values: string[], message: string) => z.string().trim().refine((v) => values.includes(v), message);
const choices = (values: string[], max: number, message = "Choose from the list") =>
  z.array(z.string()).max(max, `Choose up to ${max}`).default([]).refine((list) => list.every((v) => values.includes(v)), message);
const agree = (message: string) => z.literal(true, { errorMap: () => ({ message }) });

const person = {
  fullName: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().email("Enter a valid email").max(254),
  phone: z.string().trim().max(30).refine((v) => v.replace(/\D/g, "").length >= 10, "Enter a valid phone number"),
  location: z.string().trim().min(2, "City is required").max(160),
  instagram: z
    .string().trim().max(31).optional().or(z.literal(""))
    .refine((v) => !v || /^@?[a-zA-Z0-9._]{1,30}$/.test(v), "Enter a handle such as @name")
    .transform((v) => v ?? ""),
  portfolioLink: url,
  reelLink: url,
  photosLink: url,
  adultConfirmed: agree("Applicants must be 18 or older"),
  noGuarantee: agree("Please confirm you understand"),
};

type WorkLinks = { portfolioLink: string; reelLink: string; photosLink: string; instagram: string };
function requireWork(data: WorkLinks, ctx: z.RefinementCtx) {
  if (!data.portfolioLink && !data.reelLink && !data.photosLink && !data.instagram) {
    ctx.addIssue({ code: "custom", path: ["portfolioLink"], message: "Add at least one link, or your Instagram handle, so we can see your work" });
  }
}

export const talentSchema = z
  .object({
    ...person,
    primaryRole: choice(TALENT_ROLES, "Choose your main role"),
    secondaryRoles: choices(TALENT_ROLES, 5),
    experienceLevel: choice(EXPERIENCE_OPTIONS, "Choose your experience level"),
    travel: choice(TRAVEL_OPTIONS, "Choose how far you can travel"),
    availability: choices(AVAILABILITY_OPTIONS, AVAILABILITY_OPTIONS.length).refine((v) => v.length > 0, "Choose at least one"),
    compensation: choice(COMPENSATION_OPTIONS, "Choose a preference"),
    interests: choices(INTEREST_OPTIONS, INTEREST_OPTIONS.length),
    skills: text(1000),
    about: text(3000),
    contactConsent: agree("We need this to contact you about casting"),
  })
  .superRefine(requireWork)
  .transform((data) => ({
    ...data,
    department: departmentForRole(data.primaryRole),
    secondaryRoles: [...new Set(data.secondaryRoles)].filter((role) => role !== data.primaryRole),
  }));

export const castingSchema = z
  .object({
    ...person,
    productionSlug: z.string().trim().min(1).max(120),
    roleId: z.string().trim().min(1, "Choose a role").max(80),
    availabilityNote: z.string().trim().min(3, "Tell us when you are available").max(1000),
    whyRole: z.string().trim().min(10, "Write at least 10 characters").max(3000),
  })
  .superRefine(requireWork);

export const museSchema = z
  .object({
    ...person,
    path: choice(MUSE_PATHS, "Choose one"),
    discipline: z.string().trim().min(2, "Tell us what you do").max(200),
    availability: choices(AVAILABILITY_OPTIONS, AVAILABILITY_OPTIONS.length).refine((v) => v.length > 0, "Choose at least one"),
    objective: z.string().trim().min(10, "Write at least 10 characters").max(3000),
  })
  .superRefine(requireWork);

/** Admin statuses per intake, in working order. "new" is what every submission starts as. */
export const CREATIVE_STATUSES: Record<CreativeType, { id: string; label: string }[]> = {
  talent: [
    { id: "new", label: "Application received" },
    { id: "under_review", label: "Under review" },
    { id: "talent_pool", label: "Eligible for talent pool" },
    { id: "shortlisted", label: "Shortlisted for production" },
    { id: "invited", label: "Invitation sent" },
    { id: "audition", label: "Audition or interview" },
    { id: "confirmed", label: "Role confirmed" },
    { id: "completed", label: "Production completed" },
    { id: "credited", label: "Credits published" },
    { id: "declined", label: "Not moving forward" },
    { id: "withdrawn", label: "Withdrawn" },
  ],
  casting: [
    { id: "new", label: "Application received" },
    { id: "under_review", label: "Under review" },
    { id: "shortlisted", label: "Shortlisted" },
    { id: "invited", label: "Invitation sent" },
    { id: "audition", label: "Audition or interview" },
    { id: "confirmed", label: "Role confirmed" },
    { id: "completed", label: "Production completed" },
    { id: "credited", label: "Credits published" },
    { id: "declined", label: "Not moving forward" },
    { id: "withdrawn", label: "Withdrawn" },
  ],
  muse: [
    { id: "new", label: "Application received" },
    { id: "under_review", label: "Under review" },
    { id: "conversation", label: "In conversation" },
    { id: "active", label: "Active collaboration" },
    { id: "renewal", label: "Up for renewal" },
    { id: "ended", label: "Collaboration ended" },
    { id: "declined", label: "Not moving forward" },
    { id: "withdrawn", label: "Withdrawn" },
  ],
};

export function isCreativeStatus(type: CreativeType, status: string): boolean {
  return CREATIVE_STATUSES[type].some((s) => s.id === status);
}

export const CREATIVE_LABELS: Record<CreativeType, { admin: string; badge: string; notify: string }> = {
  talent: { admin: "Talent Applications", badge: "Talent", notify: "talent network application" },
  casting: { admin: "Casting Applications", badge: "Casting", notify: "casting application" },
  muse: { admin: "Muse Applications", badge: "Muse", notify: "Muse application" },
};

/** Applicant confirmation email, one per intake. Plain text; escaped by the sender. */
export const CREATIVE_CONFIRMATIONS: Record<CreativeType, { subject: string; body: string[] }> = {
  talent: {
    subject: "You applied to the ÉLEVÉ talent network",
    body: [
      "Thank you for applying to the ÉLEVÉ talent network. We have your application and will review it personally.",
      "If you are a fit for a future production, we will contact you at this email address. Applying is free and does not guarantee a role.",
      "To update or delete your information, reply to this email.",
    ],
  },
  casting: {
    subject: "We received your casting application",
    body: [
      "Thank you for applying. We have your casting application and will review it personally.",
      "If we would like to move forward, we will contact you at this email address. Applying is free and does not guarantee a role.",
    ],
  },
  muse: {
    subject: "We received your Muse application",
    body: [
      "Thank you for applying to the ÉLEVÉ Muse Program. We have your application and will review it personally.",
      "The program is selective. If we would like to talk about working together, we will contact you at this email address. Being a Muse does not guarantee casting in a production.",
    ],
  },
};
