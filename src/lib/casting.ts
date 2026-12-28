import { CREATIVE_STATUSES } from "@/lib/creative-applications";

/** Casting desk rules shared by server and screen. People are talent, casting or Muse applications. */

/** Board columns. A candidate's stage is one of the casting statuses. */
export const BOARD_COLUMNS: { id: string; label: string; stages: string[] }[] = [
  { id: "applied", label: "Applied", stages: ["new", "under_review"] },
  { id: "shortlisted", label: "Shortlisted", stages: ["shortlisted"] },
  { id: "invited", label: "Invited", stages: ["invited"] },
  { id: "audition", label: "Audition", stages: ["audition"] },
  { id: "confirmed", label: "Confirmed", stages: ["confirmed"] },
  { id: "completed", label: "Completed", stages: ["completed"] },
  { id: "credited", label: "Credited", stages: ["credited"] },
];
export const CLOSED_STAGES = ["declined", "withdrawn"];

/** These two are set by doing the thing (sending an invitation, publishing a credit), never by hand. */
export const EARNED_STAGES = ["invited", "credited"];

export const STAGE_LABELS: Record<string, string> = Object.fromEntries(CREATIVE_STATUSES.casting.map((s) => [s.id, s.label]));

export function movableStages(type: string) {
  return CREATIVE_STATUSES.casting.filter(
    (s) => !EARNED_STAGES.includes(s.id) && (type === "casting" || !["new", "under_review"].includes(s.id))
  );
}

/** Where a person stands with ÉLEVÉ as a whole, apart from any one production. */
export const PERSON_STATUSES = CREATIVE_STATUSES.talent.filter((s) =>
  ["new", "under_review", "talent_pool", "declined", "withdrawn"].includes(s.id)
);

/**
 * Who may be considered beyond the call they applied to: talent network members, who agreed to be
 * contacted about casting, and active Muses. A casting applicant agreed to that one production only.
 */
export function canBeInvited(type: string, status: string): boolean {
  if (CLOSED_STAGES.includes(status)) return false;
  if (type === "talent") return true;
  return type === "muse" && (status === "active" || status === "renewal");
}

export interface Placement {
  submissionId: string;
  productionId: string;
  production: string;
  roleId: string;
  role: string;
  stage: string;
  response: string;
}

export interface Person {
  /** Newest talent application, else Muse, else casting. */
  id: string;
  type: string;
  status: string;
  unread: boolean;
  /** The application a new shortlist entry or invitation hangs on; null when they never agreed to one. */
  inviteId: string | null;
  isMuse: boolean;
  name: string;
  email: string;
  phone: string;
  city: string;
  instagram: string;
  department: string;
  primaryRole: string;
  secondaryRoles: string[];
  experience: string;
  travel: string;
  availability: string[];
  compensation: string;
  interests: string[];
  skills: string;
  about: string;
  links: { label: string; href: string }[];
  appliedAt: string;
  placements: Placement[];
}

export interface PersonFilters {
  q: string;
  department: string;
  role: string;
  experience: string;
  travel: string;
  availability: string;
  compensation: string;
  standing: "" | "invitable" | "new" | "talent_pool" | "muse" | "closed";
}
export const NO_FILTERS: PersonFilters = {
  q: "", department: "", role: "", experience: "", travel: "", availability: "", compensation: "", standing: "",
};

export function filterPeople(people: Person[], f: PersonFilters, rolesByDepartment: Record<string, string[]>): Person[] {
  const words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
  return people.filter((p) => {
    const roles = [p.primaryRole, ...p.secondaryRoles];
    if (f.role && !roles.includes(f.role)) return false;
    if (f.department && !roles.some((r) => rolesByDepartment[f.department]?.includes(r))) return false;
    if (f.experience && p.experience !== f.experience) return false;
    if (f.travel && p.travel !== f.travel) return false;
    if (f.availability && !p.availability.includes(f.availability) && !p.availability.includes("Flexible")) return false;
    if (f.compensation && p.compensation !== f.compensation) return false;
    const closed = CLOSED_STAGES.includes(p.status);
    if (f.standing === "closed" ? !closed : closed) return false;
    if (f.standing === "invitable" && !p.inviteId) return false;
    if (f.standing === "muse" && !p.isMuse) return false;
    if ((f.standing === "new" || f.standing === "talent_pool") && p.status !== f.standing) return false;
    if (!words.length) return true;
    const text = [p.name, p.email, p.phone, p.city, p.instagram, p.skills, p.about, ...roles, ...p.interests, ...p.placements.map((x) => x.production)]
      .join(" ").toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

export interface Candidate {
  submissionId: string;
  type: string;
  roleId: string;
  stage: string;
  name: string;
  email: string;
  city: string;
  mainRole: string;
  isMuse: boolean;
  notes: string;
  invited: boolean;
  emailed: boolean;
  replyBy: string;
  response: string;
  responseNote: string;
  replySeen: boolean;
}

export interface CastingRole { id: string; title: string; description: string; compensation: string }

/** Today in California, YYYY-MM-DD, matching how casting deadlines close. */
export function pacificToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(now);
}

export function inTwoWeeks(now = new Date()): string {
  return pacificToday(new Date(now.getTime() + 14 * 86_400_000));
}

export type InvitationState = "open" | "answered" | "closed";
export function invitationState(row: { inviteKey: string; response: string; replyBy: string }, key: string, now = new Date()): InvitationState {
  if (!key || row.inviteKey !== key) return "closed";
  if (row.response) return "answered";
  return row.replyBy && pacificToday(now) > row.replyBy ? "closed" : "open";
}
