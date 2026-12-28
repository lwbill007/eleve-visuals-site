import { isCreativeType } from "@/lib/creative-applications";
import { prisma } from "./db";
import { getVerifiedRevenueByEmail } from "./payments";




function parseSubmissionData(raw: string): Record<string, unknown> {
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function parseName(data: Record<string, unknown>): string {
  return (
    (typeof data.fullName === "string" && data.fullName) ||
    (typeof data.name === "string" && data.name) ||
    ""
  );
}

import { estimateSubmissionValue } from "@/lib/estimate-budget";
import {
  PIPELINE_STAGES,
  isOpenPipelineValueStatus,
  isProductionOrClosedValueStatus,
  normalizeInquiryStatus,
  type ProductionStatus,
} from "@/lib/booking-pipeline";

function parseEmail(data: Record<string, unknown>, fallback: string): string {
  return (typeof data.email === "string" && data.email) || fallback;
}

function inferCrmSegment(data: Record<string, unknown>): string {
  const pkg = typeof data.packageId === "string" ? data.packageId : "";
  const cat = typeof data.projectCategory === "string" ? data.projectCategory : "";
  if (/reserve|legacy/i.test(pkg)) return "Creative Partner";
  if (/event/i.test(cat)) return "Event";
  if (/business|ascend|apex|brand/i.test(`${pkg} ${cat}`)) return "Business";
  if (/video-|monthly-|video|motion|film/i.test(`${pkg} ${cat}`)) return "Brand";
  return "Portrait";
}

interface ContactAggregate {
  id: string;
  name: string;
  email: string;
  phone: string;
  instagram: string;
  source: string;
  tags: string[];
  status: string;
  bookings: number;
  applications: number;
  contacts: number;
  revenue: number;
  /** Real, Stripe-confirmed or reconciled revenue for this client — see `getVerifiedRevenueByEmail()`.
   * `0` genuinely means "no verified payments on file," not "unknown" — check `revenue` (the
   * pipeline-stage estimate) as the honest fallback when this is 0. */
  verifiedRevenueCents: number;
  lastActivity: string;
  notes: string;
  pipelineStage: ProductionStatus | null;
  pipelineStageUpdatedAt: string | null;
}

/** Reads every submission on purpose: a repeat client must not lose their early history. */
async function computeCrmAggregates(): Promise<Map<string, ContactAggregate>> {
  const submissions = await prisma.submission.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      type: true,
      status: true,
      data: true,
      contactEmail: true,
      createdAt: true,
      updatedAt: true,
      notes: true,
    },
  });

  const byEmail = new Map<string, ContactAggregate>();

  for (const row of submissions) {
    const data = parseSubmissionData(row.data);
    const email = (row.contactEmail || parseEmail(data, "")).toLowerCase().trim();
    if (!email) continue;

    const existing = byEmail.get(email) ?? {
      id: email,
      name: parseName(data),
      email,
      phone: typeof data.phone === "string" ? data.phone : "",
      instagram: typeof data.instagram === "string" ? data.instagram : "",
      source:
        (typeof data.referralSource === "string" && data.referralSource) ||
        (typeof data.howDidYouHear === "string" && data.howDidYouHear) ||
        "Website",
      tags: [] as string[],
      status: "lead",
      bookings: 0,
      applications: 0,
      contacts: 0,
      revenue: 0,
      verifiedRevenueCents: 0,
      lastActivity: row.createdAt.toISOString(),
      notes: "",
      pipelineStage: null as ProductionStatus | null,
      pipelineStageUpdatedAt: null as string | null,
    };

    if (parseName(data)) existing.name = parseName(data);
    if (typeof data.phone === "string" && data.phone) existing.phone = data.phone;
    if (typeof data.instagram === "string" && data.instagram) existing.instagram = data.instagram;
    if (row.notes) existing.notes = row.notes;
    if (row.createdAt.toISOString() > existing.lastActivity) existing.lastActivity = row.createdAt.toISOString();

    if (row.type === "booking") {
      existing.bookings += 1;
      const stage = normalizeInquiryStatus(row.status);
      const updatedAt = row.updatedAt.toISOString();
      if (!existing.pipelineStageUpdatedAt || updatedAt > existing.pipelineStageUpdatedAt) {
        existing.pipelineStage = stage;
        existing.pipelineStageUpdatedAt = updatedAt;
      }
      const q = data.qualification as
        | { crmSegment?: string; packageName?: string }
        | undefined;
      const segment =
        (typeof q?.crmSegment === "string" && q.crmSegment) ||
        inferCrmSegment(data);
      if (segment && !existing.tags.includes(segment)) existing.tags.push(segment);

      const estValue = estimateSubmissionValue(data);
      if (
        (segment === "Creative Partner" || estValue >= 5000) &&
        !existing.tags.includes("VIP")
      ) {
        existing.tags.push("VIP");
      }

      if (typeof q?.packageName === "string" && q.packageName && !existing.tags.includes(q.packageName)) {
        existing.tags.push(q.packageName);
      }

      if (stage === "delivered" || stage === "follow_up") {
        existing.revenue += estimateSubmissionValue(data);
        existing.status = existing.bookings > 1 ? "repeat" : "completed";
        if (existing.bookings > 1 && !existing.tags.includes("Repeat Client")) {
          existing.tags.push("Repeat Client");
        }
      } else if (stage === "booked" || stage === "planning" || stage === "production" || stage === "editing") {
        existing.status = "booked";
      } else if (stage === "discovery" || stage === "proposal" || stage === "qualified") {
        existing.status = "interested";
      }
    } else if (row.type === "session") {
      existing.applications += 1;
      existing.tags.push("Sessions");
    } else {
      existing.contacts += 1;
    }

    if (existing.bookings > 1) {
      existing.status = "vip";
      if (!existing.tags.includes("VIP")) existing.tags.push("VIP");
      if (!existing.tags.includes("Repeat Client")) existing.tags.push("Repeat Client");
    }

    byEmail.set(email, existing);
  }

  const verifiedRevenue = await getVerifiedRevenueByEmail([...byEmail.keys()]);
  for (const [email, aggregate] of byEmail) {
    aggregate.verifiedRevenueCents = verifiedRevenue.get(email)?.totalCents ?? 0;
  }

  return byEmail;
}

export async function getAdminCRMContacts() {
  const byEmail = await computeCrmAggregates();
  return [...byEmail.values()].sort(
    (a, b) => new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime()
  );
}

export async function getAdminPipeline() {
  const [bookings, crmByEmail] = await Promise.all([
    prisma.submission.findMany({
      where: { type: "booking" },
      orderBy: { updatedAt: "desc" },
      select: { id: true, status: true, data: true, contactEmail: true, createdAt: true, updatedAt: true },
    }),
    computeCrmAggregates(),
  ]);

  const columns = PIPELINE_STAGES.map((stage) => ({
    id: stage.id,
    label: stage.label,
    items: bookings
      .filter((b) => normalizeInquiryStatus(b.status) === stage.id)
      .map((b) => {
        const data = parseSubmissionData(b.data);
        const q = data.qualification as
          | { estimatedProjectValue?: number; packageName?: string; leadScore?: number; priority?: string }
          | undefined;
        const category =
          (typeof q?.packageName === "string" && q.packageName) ||
          (typeof data.projectCategory === "string" && data.projectCategory) ||
          (Array.isArray(data.serviceTypes) && (data.serviceTypes as string[])[0]) ||
          (typeof data.serviceType === "string" ? data.serviceType : "");
        const email = (b.contactEmail || parseEmail(data, "")).toLowerCase().trim();
        const contact = email ? crmByEmail.get(email) : undefined;
        return {
          id: b.id,
          name: parseName(data) || b.contactEmail || "Unknown",
          email: b.contactEmail || parseEmail(data, ""),
          service: category,
          value: estimateSubmissionValue(data),
          valueQuality: "estimated" as const,
          leadScore: typeof q?.leadScore === "number" ? q.leadScore : undefined,
          priority: typeof q?.priority === "string" ? q.priority : undefined,
          createdAt: b.createdAt.toISOString(),
          updatedAt: b.updatedAt.toISOString(),
          ageDays: Math.floor((Date.now() - b.updatedAt.getTime()) / 86400000),
          status: normalizeInquiryStatus(b.status),
          contactBookingsCount: contact?.bookings,
          contactRevenue: contact?.revenue,
          isRepeatClient: (contact?.bookings ?? 0) > 1,
        };
      }),
  }));

  // Every stage, including delivered/follow_up/archived — NOT the default "pipeline value."
  // Callers wanting "how much open opportunity is in the pipeline" want openPipelineValue below.
  const allStagesValue = columns.reduce(
    (sum, col) => sum + col.items.reduce((s, i) => s + i.value, 0),
    0
  );
  const items = columns.flatMap((column) => column.items);
  const openPipelineValue = items
    .filter((item) => isOpenPipelineValueStatus(item.status))
    .reduce((sum, item) => sum + item.value, 0);
  const productionOrClosedValue = items
    .filter((item) => isProductionOrClosedValueStatus(item.status))
    .reduce((sum, item) => sum + item.value, 0);

  return { columns, allStagesValue, openPipelineValue, productionOrClosedValue };
}

export async function adminGlobalSearch(q: string) {
  const query = q.trim().toLowerCase();
  if (!query || query.length < 2) return { results: [] };

  const [submissions, portfolio, sessions, services] = await Promise.all([
    prisma.submission.findMany({
      take: 20,
      orderBy: { createdAt: "desc" },
      select: { id: true, type: true, data: true, contactEmail: true, status: true },
    }),
    prisma.portfolioItem.findMany({
      where: { OR: [{ title: { contains: query, mode: "insensitive" } }, { slug: { contains: query, mode: "insensitive" } }] },
      take: 8,
      select: { id: true, title: true, slug: true },
    }),
    prisma.sessionVolume.findMany({
      where: { OR: [{ title: { contains: query, mode: "insensitive" } }, { slug: { contains: query, mode: "insensitive" } }] },
      take: 8,
      select: { id: true, title: true, slug: true, volumeNumber: true },
    }),
    prisma.service.findMany({
      where: { title: { contains: query, mode: "insensitive" } },
      take: 6,
      select: { id: true, title: true, slug: true },
    }),
  ]);

  const results: { id: string; label: string; sub: string; href: string; category: string }[] = [];

  for (const s of submissions) {
    const data = parseSubmissionData(s.data);
    const name = parseName(data);
    const email = s.contactEmail || parseEmail(data, "");
    const haystack = `${name} ${email} ${s.type} ${s.status}`.toLowerCase();
    if (!haystack.includes(query)) continue;
    results.push({
      id: s.id,
      label: name || email || "Submission",
      sub: `${s.type} · ${s.status}`,
      href: s.type === "session" ? "/admin/applications" : `/admin/submissions?type=${s.type}`,
      category: s.type === "session" || isCreativeType(s.type) ? "Applications" : s.type === "booking" ? "Bookings" : "Contacts",
    });
  }

  for (const p of portfolio) {
    results.push({
      id: p.id,
      label: p.title,
      sub: "Portfolio",
      href: "/admin/portfolio",
      category: "Portfolio",
    });
  }

  for (const v of sessions) {
    results.push({
      id: v.id,
      label: `Vol. ${v.volumeNumber} — ${v.title}`,
      sub: "ÉLEVÉ Sessions",
      href: "/admin/sessions",
      category: "Sessions",
    });
  }

  for (const s of services) {
    results.push({
      id: s.id,
      label: s.title,
      sub: "Service",
      href: "/admin/services",
      category: "Services",
    });
  }

  return { results: results.slice(0, 20) };
}
