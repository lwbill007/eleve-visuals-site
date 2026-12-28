import "server-only";
import { randomBytes } from "node:crypto";
import { Prisma, type CastingCandidate, type Submission } from "@prisma/client";
import { canBeInvited, invitationState, movableStages, CLOSED_STAGES, type Candidate, type Person, type Placement } from "@/lib/casting";
import { createInvitationToken, readInvitationToken } from "@/lib/casting-invitation-token";
import { getNotificationSettings, getProductions, getSiteConfig } from "@/lib/content";
import { prisma } from "@/lib/db";
import { escapeHtml, sendEmail } from "@/lib/email";
import { formatDay, type Production } from "@/lib/productions";

const PERSON_TYPES = ["talent", "muse", "casting"];

/** A problem worth showing to the person who clicked. */
export class CastingError extends Error {}

type Data = Record<string, unknown>;
type Row = Pick<Submission, "id" | "type" | "status" | "read" | "data" | "contactEmail" | "createdAt">;
const rowSelect = { id: true, type: true, status: true, read: true, data: true, contactEmail: true, createdAt: true } as const;

function parse(raw: string): Data {
  try {
    const value = JSON.parse(raw) as unknown;
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Data) : {};
  } catch {
    return {};
  }
}
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const web = (v: unknown) => (/^https?:\/\//i.test(str(v)) ? str(v) : "");
const emailOf = (row: Pick<Row, "contactEmail" | "data">) => (row.contactEmail || str(parse(row.data).email)).toLowerCase();

function appliedTo(row: Pick<Row, "type" | "data">, productions: Production[]) {
  if (row.type !== "casting") return null;
  const data = parse(row.data);
  const production = productions.find((p) => p.slug === data.productionSlug);
  return production ? { productionId: production.id, roleId: str(data.roleId) } : null;
}

/** Casting applications keep their stage on the application itself, so the inbox and board always agree. */
const stageOf = (row: Pick<Row, "type" | "status">, candidate?: Pick<CastingCandidate, "stage">) =>
  row.type === "casting" ? row.status : (candidate?.stage ?? "shortlisted");

function toPerson(rows: Row[], placements: Placement[]): Person {
  const main = PERSON_TYPES.map((t) => rows.find((r) => r.type === t)).find(Boolean) as Row;
  const data = parse(main.data);
  const invitable = rows.find((r) => canBeInvited(r.type, r.status));
  // Someone who left or was turned down in the talent network is not approached through an older entry.
  const blocked = main.type === "talent" && CLOSED_STAGES.includes(main.status);
  return {
    id: main.id, type: main.type, status: main.status, unread: rows.some((r) => !r.read),
    inviteId: blocked ? null : (invitable?.id ?? null),
    isMuse: rows.some((r) => r.type === "muse" && canBeInvited("muse", r.status)),
    name: str(data.fullName) || "No name given", email: emailOf(main), phone: str(data.phone), city: str(data.location),
    instagram: str(data.instagram).replace(/^@/, ""), department: str(data.department),
    primaryRole: str(data.primaryRole) || str(data.discipline) || str(data.role), secondaryRoles: list(data.secondaryRoles),
    experience: str(data.experienceLevel), travel: str(data.travel), availability: list(data.availability), compensation: str(data.compensation),
    interests: list(data.interests), skills: str(data.skills), about: str(data.about) || str(data.objective) || str(data.whyRole),
    links: [
      { label: "Portfolio", href: web(data.portfolioLink) }, { label: "Reel", href: web(data.reelLink) }, { label: "Photos", href: web(data.photosLink) },
    ].filter((l) => l.href),
    appliedAt: main.createdAt.toISOString(), placements,
  };
}

function group(rows: Row[]): Row[][] {
  const groups = new Map<string, Row[]>();
  for (const row of rows) {
    const key = emailOf(row) || row.id;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return [...groups.values()];
}

async function placementsFor(rows: Row[], productions: Production[]) {
  const candidates = await prisma.castingCandidate.findMany({ where: { submissionId: { in: rows.map((r) => r.id) } }, orderBy: { updatedAt: "desc" } });
  return (row: Row): Placement[] => {
    const mine = candidates.filter((c) => c.submissionId === row.id);
    const applied = appliedTo(row, productions);
    const entries: { productionId: string; roleId: string; candidate?: CastingCandidate }[] = mine.map((c) => ({ productionId: c.productionId, roleId: c.roleId, candidate: c }));
    if (applied && !entries.some((e) => e.productionId === applied.productionId && e.roleId === applied.roleId)) entries.push(applied);
    return entries.map(({ productionId, roleId, candidate }) => {
      const production = productions.find((p) => p.id === productionId);
      return {
        submissionId: row.id, productionId, production: production?.title ?? "Removed production", roleId,
        role: production?.casting.roles.find((r) => r.id === roleId)?.title ?? "Removed role", stage: stageOf(row, candidate), response: candidate?.response ?? "",
      };
    });
  };
}

export async function getPeople(): Promise<Person[]> {
  const [rows, productions] = await Promise.all([
    prisma.submission.findMany({ where: { type: { in: PERSON_TYPES } }, orderBy: { createdAt: "desc" }, select: rowSelect }),
    getProductions(),
  ]);
  const placements = await placementsFor(rows, productions);
  return group(rows).map((g) => toPerson(g, g.flatMap(placements)));
}

export async function getPerson(submissionId: string) {
  const row = await prisma.submission.findUnique({ where: { id: submissionId }, select: rowSelect });
  if (!row || !PERSON_TYPES.includes(row.type)) return null;
  const email = emailOf(row);
  const where = email ? { contactEmail: { equals: email, mode: "insensitive" as const } } : { id: row.id };
  const [found, productions] = await Promise.all([
    prisma.submission.findMany({ where: { type: { in: PERSON_TYPES }, ...where }, orderBy: { createdAt: "desc" }, select: { ...rowSelect, notes: true } }),
    getProductions(),
  ]);
  const rows = found.length ? found : [{ ...row, notes: "" }];
  const placements = await placementsFor(rows, productions);
  const person = toPerson(rows, rows.flatMap(placements));
  return {
    person,
    notes: rows.find((r) => r.id === person.id)?.notes ?? "",
    unreadIds: rows.filter((r) => !r.read).map((r) => r.id),
    applications: rows.map((r) => ({ id: r.id, type: r.type, status: r.status, createdAt: r.createdAt.toISOString(), answers: parse(r.data) })),
  };
}

export async function getBoard(productionId: string): Promise<{ production: Production; candidates: Candidate[] } | null> {
  const productions = await getProductions();
  const production = productions.find((p) => p.id === productionId);
  if (!production) return null;
  const [saved, applications] = await Promise.all([
    prisma.castingCandidate.findMany({ where: { productionId }, include: { submission: { select: rowSelect } }, orderBy: { createdAt: "asc" } }),
    prisma.submission.findMany({ where: { type: "casting" }, orderBy: { createdAt: "asc" }, select: rowSelect }),
  ]);
  const entries: { row: Row; roleId: string; candidate?: CastingCandidate }[] = saved.map((c) => ({ row: c.submission, roleId: c.roleId, candidate: c }));
  for (const row of applications) {
    const applied = appliedTo(row, productions);
    if (applied?.productionId !== productionId || entries.some((e) => e.row.id === row.id)) continue;
    entries.push({ row, roleId: applied.roleId });
  }
  return {
    production,
    candidates: entries.map(({ row, roleId, candidate: c }) => {
      const data = parse(row.data);
      return {
        submissionId: row.id, type: row.type, roleId, stage: stageOf(row, c), name: str(data.fullName) || "No name given", email: emailOf(row),
        city: str(data.location), mainRole: str(data.primaryRole) || str(data.discipline), isMuse: row.type === "muse", notes: c?.notes ?? "",
        invited: Boolean(c?.inviteKey), emailed: Boolean(c?.emailedAt), replyBy: c?.replyBy ?? "", response: c?.response ?? "",
        responseNote: c?.responseNote ?? "", replySeen: c?.replySeen ?? true,
      };
    }),
  };
}

export async function getCastingOverview() {
  const [productions, people, replies] = await Promise.all([
    getProductions(),
    getPeople(),
    prisma.castingCandidate.findMany({ where: { replySeen: false }, orderBy: { respondedAt: "desc" }, include: { submission: { select: { data: true } } } }),
  ]);
  const placements = people.flatMap((p) => p.placements);
  return {
    productions: productions.map((p) => {
      const mine = placements.filter((x) => x.productionId === p.id && !CLOSED_STAGES.includes(x.stage));
      const filled = new Set(mine.filter((x) => ["confirmed", "completed", "credited"].includes(x.stage)).map((x) => x.roleId));
      return {
        id: p.id, title: p.title, status: p.status, published: p.published, roles: p.casting.roles.length,
        filled: p.casting.roles.filter((r) => filled.has(r.id)).length, people: mine.length, applied: mine.filter((x) => x.stage === "new").length,
      };
    }),
    waiting: people.filter((p) => p.status === "new"),
    total: people.length,
    replies: replies.flatMap((c) => {
      const production = productions.find((p) => p.id === c.productionId);
      return production
        ? [{ id: c.id, productionId: c.productionId, submissionId: c.submissionId, name: str(parse(c.submission.data).fullName) || "No name given", production: production.title,
            role: production.casting.roles.find((r) => r.id === c.roleId)?.title ?? "Removed role", response: c.response, note: c.responseNote }]
        : [];
    }),
  };
}

export interface Key { submissionId: string; productionId: string; roleId: string }

/** Loads the person and role, and refuses anything the person did not agree to. */
async function resolve(key: Key) {
  const [row, productions] = await Promise.all([
    prisma.submission.findUnique({ where: { id: key.submissionId }, select: rowSelect }),
    getProductions(),
  ]);
  const production = productions.find((p) => p.id === key.productionId);
  const role = production?.casting.roles.find((r) => r.id === key.roleId);
  if (!row || !PERSON_TYPES.includes(row.type)) throw new CastingError("That person is no longer on file.");
  if (!production || !role) throw new CastingError("That role is no longer in the production.");
  const candidate = await prisma.castingCandidate.findUnique({ where: { submissionId_productionId_roleId: key } });
  const applied = appliedTo(row, productions);
  if (row.type === "casting" && (applied?.productionId !== key.productionId || applied.roleId !== key.roleId)) {
    throw new CastingError("They applied for one role only. Ask them to join the talent network before considering them for others.");
  }
  return { row, production, role, candidate };
}

/** Sets the stage in the one place it lives, plus any other fields. */
async function save(key: Key, type: string, stage: string | null, fields: Prisma.CastingCandidateUncheckedUpdateInput = {}) {
  return prisma.$transaction(async (tx) => {
    if (stage && type === "casting") await tx.submission.update({ where: { id: key.submissionId }, data: { status: stage } });
    return tx.castingCandidate.upsert({
      where: { submissionId_productionId_roleId: key },
      create: { ...key, ...(stage ? { stage } : {}), ...(fields as Prisma.CastingCandidateUncheckedCreateInput) },
      update: { ...(stage ? { stage } : {}), ...fields },
    });
  });
}

export async function shortlist(key: Key) {
  const { row, candidate, role } = await resolve(key);
  if (candidate) throw new CastingError(`Already on the list for ${role.title}.`);
  if (!canBeInvited(row.type, row.status)) throw new CastingError("They are not open to new casting. Check their status first.");
  const board = await getBoard(key.productionId);
  const email = emailOf(row);
  if (email && board?.candidates.some((c) => c.roleId === key.roleId && c.email === email)) throw new CastingError(`Already on the list for ${role.title}.`);
  await save(key, row.type, "shortlisted");
}

export async function moveCandidate(key: Key, stage: string) {
  const { row, candidate } = await resolve(key);
  if (row.type !== "casting" && !candidate) throw new CastingError("Shortlist them first.");
  if (!movableStages(row.type).some((s) => s.id === stage)) throw new CastingError("That stage is set by sending an invitation or publishing a credit.");
  // Closing someone's place also switches off a private link they have not answered.
  await save(key, row.type, stage, CLOSED_STAGES.includes(stage) && !candidate?.response ? { inviteKey: "" } : {});
}

export async function saveCandidateNotes(key: Key, notes: string) {
  const { row, candidate } = await resolve(key);
  if (row.type !== "casting" && !candidate) throw new CastingError("Shortlist them first.");
  await save(key, row.type, candidate ? null : row.status, { notes: notes.slice(0, 5000) });
}

export async function markReplySeen(key: Key) {
  await prisma.castingCandidate.updateMany({ where: { ...key, replySeen: false }, data: { replySeen: true } });
}

export async function removeCandidate(key: Key) {
  const { row, candidate } = await resolve(key);
  if (row.type === "casting") throw new CastingError("They applied for this role. Use Not moving forward instead.");
  if (candidate?.invitedAt) throw new CastingError("They have been invited, so the record stays. Use Not moving forward instead.");
  await prisma.castingCandidate.deleteMany({ where: { ...key, invitedAt: null } });
}

async function invitationUrl(candidateId: string, inviteKey: string, origin: string) {
  return `${origin}/invitation/${await createInvitationToken(candidateId, inviteKey)}`;
}

/** Creates (or updates) the private invitation, and emails it only when asked to. */
export async function invite(key: Key, input: { message: string; replyBy: string; email: boolean }, origin: string) {
  const { row, production, role, candidate } = await resolve(key);
  if (row.type !== "casting" && !candidate) throw new CastingError("Shortlist them first.");
  const allowed = row.type === "casting" ? !CLOSED_STAGES.includes(row.status) : canBeInvited(row.type, row.status);
  if (!allowed) throw new CastingError("They are not open to new casting. Check their status first.");
  if (["confirmed", "completed", "credited"].includes(stageOf(row, candidate ?? undefined))) throw new CastingError("They already have this role.");
  const to = emailOf(row);
  if (input.email && !to) throw new CastingError("There is no email address on file. Copy the link instead.");
  // An unanswered link stays the same when it is sent again; after an answer, a new one is made.
  const inviteKey = candidate?.inviteKey && !candidate.response ? candidate.inviteKey : randomBytes(18).toString("base64url");
  const saved = await save(key, row.type, "invited", {
    inviteKey, inviteMessage: input.message, replyBy: input.replyBy, invitedAt: new Date(), response: "", responseNote: "", respondedAt: null, replySeen: true,
  });
  const url = await invitationUrl(saved.id, inviteKey, origin);
  if (!input.email) return { url, emailed: false };

  const site = await getSiteConfig();
  const first = str(parse(row.data).fullName).split(" ")[0];
  const e = escapeHtml;
  const emailed = await sendEmail({
    to, replyTo: site.email || undefined, subject: `An invitation from ÉLEVÉ: ${role.title} in ${production.title}`,
    html: `<p>${first ? `Hi ${e(first)},` : "Hello,"}</p>
<p>We would like to invite you to be considered for <strong>${e(role.title)}</strong> in <strong>${e(production.title)}</strong>.</p>
${input.message ? `<p>${e(input.message).replace(/\n/g, "<br>")}</p>` : ""}
${role.compensation ? `<p>Pay: ${e(role.compensation)}</p>` : ""}
<p><a href="${e(url)}">See the invitation and answer</a></p>
<p>Please answer by ${e(formatDay(input.replyBy))}. This link is private to you. Saying yes tells us you are interested; it does not confirm the role.</p>
<p>ÉLEVÉ Visuals</p>`,
  });
  if (emailed) await prisma.castingCandidate.update({ where: { id: saved.id }, data: { emailedAt: new Date() } });
  return { url, emailed };
}

export async function getInvitationLink(key: Key, origin: string) {
  const { candidate } = await resolve(key);
  if (!candidate?.inviteKey) throw new CastingError("There is no open invitation.");
  return invitationUrl(candidate.id, candidate.inviteKey, origin);
}

export async function cancelInvitation(key: Key) {
  const { row, candidate } = await resolve(key);
  if (!candidate?.inviteKey || candidate.response) throw new CastingError("There is no open invitation.");
  await save(key, row.type, "shortlisted", { inviteKey: "" });
}

/** What the invited person sees. Returns null for a link that never existed. */
export async function readInvitation(token: string) {
  const claim = await readInvitationToken(token);
  if (!claim) return null;
  const candidate = await prisma.castingCandidate.findUnique({ where: { id: claim.candidateId }, include: { submission: { select: rowSelect } } });
  if (!candidate) return null;
  const production = (await getProductions()).find((p) => p.id === candidate.productionId);
  const role = production?.casting.roles.find((r) => r.id === candidate.roleId);
  const state = production && role ? invitationState(candidate, claim.inviteKey) : "closed";
  return { candidate, production, role, state, name: str(parse(candidate.submission.data).fullName) };
}

export async function answerInvitation(token: string, response: "yes" | "no", note: string): Promise<"ok" | "closed" | "answered"> {
  const invitation = await readInvitation(token);
  if (!invitation) return "closed";
  if (invitation.state !== "open") return invitation.state;
  const { candidate, production, role, name } = invitation;
  const done = await prisma.$transaction(async (tx) => {
    // The conditions make a double click, or a link cancelled a moment ago, harmless.
    const { count } = await tx.castingCandidate.updateMany({
      where: { id: candidate.id, inviteKey: candidate.inviteKey, response: "" },
      data: { response, responseNote: note, respondedAt: new Date(), replySeen: false, ...(response === "no" ? { stage: "withdrawn" } : {}) },
    });
    if (count && response === "no" && candidate.submission.type === "casting") {
      await tx.submission.update({ where: { id: candidate.submissionId }, data: { status: "withdrawn" } });
    }
    return count > 0;
  });
  if (!done) return "answered";
  await notifyReply(name, response, note, `${role?.title} in ${production?.title}`).catch((error) => console.error("[casting] reply notice failed:", error));
  return "ok";
}

async function notifyReply(name: string, response: "yes" | "no", note: string, what: string) {
  const [settings, site] = await Promise.all([getNotificationSettings(), getSiteConfig()]);
  const to = settings.notificationEmails.length ? settings.notificationEmails : site.email ? [site.email] : [];
  if (!settings.emailEnabled || !to.length) return;
  const said = response === "yes" ? "said yes" : "said no";
  await sendEmail({
    to, subject: `${name || "Someone"} ${said}: ${what}`,
    html: `<p>${escapeHtml(name || "Someone")} ${said} to your invitation for ${escapeHtml(what)}.</p>${note ? `<p>${escapeHtml(note).replace(/\n/g, "<br>")}</p>` : ""}<p><a href="${escapeHtml(site.url)}/admin/casting">Open casting</a></p>`,
  });
}

/** Adds the credit to the production. It shows on the site once the production is published. */
export async function publishCredit(key: Key, credit: { name: string; role: string; kind: "cast" | "crew"; profileSlug: string }) {
  const { row, candidate, production } = await resolve(key);
  if (!candidate && row.type !== "casting") throw new CastingError("Shortlist them first.");
  if (stageOf(row, candidate ?? undefined) !== "completed") throw new CastingError("Mark the production completed for them first.");
  if (credit.profileSlug && !(await prisma.castMember.findFirst({ where: { slug: credit.profileSlug }, select: { id: true } }))) throw new CastingError("That profile no longer exists.");
  await prisma.$transaction(async (tx) => {
    // Lock the list, and edit the stored text rather than the parsed copy, so nothing else in it is lost.
    const [stored] = await tx.$queryRaw<{ value: string }[]>`SELECT "value" FROM "SiteContent" WHERE "key" = 'originals' FOR UPDATE`;
    const all = JSON.parse(stored?.value ?? "[]") as Record<string, unknown>[];
    const target = all.find((p) => p.id === key.productionId);
    if (!target) throw new CastingError("That production no longer exists.");
    const field = credit.kind === "cast" ? "cast" : "credits";
    const people = (Array.isArray(target[field]) ? target[field] : []) as { name?: string; role?: string }[];
    if (!people.some((p) => p.name === credit.name && p.role === credit.role)) {
      target[field] = [...people, { name: credit.name, role: credit.role, profileSlug: credit.profileSlug }];
      await tx.siteContent.update({ where: { key: "originals" }, data: { value: JSON.stringify(all) } });
    }
    if (row.type === "casting") await tx.submission.update({ where: { id: row.id }, data: { status: "credited" } });
    await tx.castingCandidate.upsert({ where: { submissionId_productionId_roleId: key }, create: { ...key, stage: "credited" }, update: { stage: "credited" } });
  });
  return { live: production.published };
}

/** Public profiles a credit can link to. */
export async function getProfileChoices(): Promise<{ slug: string; name: string }[]> {
  const rows = await prisma.castMember.findMany({ where: { enableProfile: true, slug: { not: "" } }, select: { slug: true, fullName: true, stageName: true }, orderBy: { fullName: "asc" } });
  return [...new Map(rows.map((r) => [r.slug, { slug: r.slug, name: r.stageName || r.fullName }])).values()];
}
