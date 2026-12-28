"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { adminFetch } from "@/lib/admin-fetch";
import { AdminShell } from "@/components/admin/AdminShell";
import { TimeStamp } from "@/components/admin/TimeStamp";
import { useAdminToast } from "@/components/admin/AdminToast";
import {
  WorkspaceChrome,
  WorkspaceEmpty,
  WorkspaceError,
  WorkspaceLoading,
  WorkspaceToolbar,
} from "@/components/admin/os/WorkspaceFrame";
import { OsCapabilityGrid, type OsCapability } from "@/components/admin/os/OsCapabilityGrid";
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUS_COLORS,
  INQUIRY_STATUSES,
  INQUIRY_STATUS_LABELS,
  INQUIRY_STATUS_COLORS,
  normalizeInquiryStatus,
  type ApplicationStatus,
  type InquiryStatus,
} from "@/lib/types";
import { CREATIVE_LABELS, CREATIVE_STATUSES, CREATIVE_TYPES, isCreativeType } from "@/lib/creative-applications";
import { cn } from "@/lib/utils";
import { formatInquiryId } from "@/lib/booking";
import { BookingCommandCenter } from "@/components/admin/booking/BookingCommandCenter";
import { METRIC_OWNERS, type MissingMetric } from "@/lib/ai/platform/metric-owners";
import { osEyebrow, osPage } from "@/lib/ai/platform/os-systems";
import {
  BOOKING_OUTREACH_SCHEDULE_DAYS,
  UNREACHED_BOOKING_EXPIRY_DAYS,
} from "@/lib/booking-expiration";

interface Submission {
  id: string;
  type: string;
  data: Record<string, unknown>;
  status: string;
  notes: string;
  read: boolean;
  ipAddress?: string;
  userAgent?: string;
  returningContact?: boolean;
  contactSubmissionCount?: number;
  expiresAt?: string | null;
  daysUntilExpiry?: number | null;
  createdAt: string;
  updatedAt: string;
}

const TYPE_BADGE: Record<string, string> = {
  booking: "border-[#b8a88a]/40 bg-[#b8a88a]/15 text-[#d8c8a8]",
  contact: "border-blue-500/30 bg-blue-500/15 text-blue-300",
  session: "border-purple-500/30 bg-purple-500/15 text-purple-300",
  talent: "border-teal-500/30 bg-teal-500/15 text-teal-300",
  casting: "border-amber-500/30 bg-amber-500/15 text-amber-300",
  muse: "border-pink-500/30 bg-pink-500/15 text-pink-300",
};

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function DetailRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd className="text-cream">{value}</dd>
    </div>
  );
}

function ContactSubmissionDetail({ data }: { data: Record<string, unknown> }) {
  return (
    <dl className="mt-4 grid gap-3 text-sm text-fog sm:grid-cols-2">
      <DetailRow label="Subject" value={asString(data.subject)} />
      <DetailRow label="Email" value={asString(data.email)} />
      <div className="sm:col-span-2">
        <dt className="text-xs uppercase tracking-wide text-muted">Message</dt>
        <dd className="mt-1 whitespace-pre-wrap text-cream">{asString(data.message) ?? "—"}</dd>
      </div>
    </dl>
  );
}

function SessionSubmissionDetail({ data }: { data: Record<string, unknown> }) {
  return (
    <dl className="mt-4 grid gap-3 text-sm text-fog sm:grid-cols-2">
      <DetailRow label="Volume" value={asString(data.sessionVolumeTitle)} />
      <DetailRow label="Role" value={asString(data.role)} />
      <DetailRow label="Experience" value={asString(data.experienceLevel)} />
      <DetailRow label="Phone" value={asString(data.phone)} />
      <DetailRow label="Instagram" value={asString(data.instagram)} />
      <div className="sm:col-span-2">
        <dt className="text-xs uppercase tracking-wide text-muted">Portfolio</dt>
        <dd className="text-cream break-all">{asString(data.portfolioLink) ?? "—"}</dd>
      </div>
      <div className="sm:col-span-2">
        <dt className="text-xs uppercase tracking-wide text-muted">Why participate</dt>
        <dd className="mt-1 whitespace-pre-wrap text-cream">
          {asString(data.whyParticipate) ?? "—"}
        </dd>
      </div>
      <div className="sm:col-span-2">
        <dt className="text-xs uppercase tracking-wide text-muted">Theme fit</dt>
        <dd className="mt-1 whitespace-pre-wrap text-cream">{asString(data.themeFit) ?? "—"}</dd>
      </div>
    </dl>
  );
}

const CREATIVE_FIELDS: [key: string, label: string][] = [
  ["production", "Production"],
  ["role", "Role"],
  ["path", "Applying as"],
  ["primaryRole", "Main role"],
  ["department", "Department"],
  ["secondaryRoles", "Other roles"],
  ["discipline", "Discipline"],
  ["experienceLevel", "Experience"],
  ["email", "Email"],
  ["phone", "Phone"],
  ["location", "Location"],
  ["travel", "Travel"],
  ["availability", "Availability"],
  ["availabilityNote", "Availability"],
  ["compensation", "Pay preference"],
  ["interests", "Interests"],
  ["instagram", "Instagram"],
  ["portfolioLink", "Portfolio"],
  ["reelLink", "Reel"],
  ["photosLink", "Photos"],
  ["skills", "Skills"],
  ["whyRole", "Why this role"],
  ["objective", "What they want to make"],
  ["about", "Also"],
];

function creativeValue(value: unknown): string {
  return Array.isArray(value) ? asStringArray(value).join(", ") : (asString(value) ?? "");
}

/** Talent, casting and Muse applications share one read-only layout; empty answers are left out. */
function CreativeSubmissionDetail({ data }: { data: Record<string, unknown> }) {
  return (
    <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
      {CREATIVE_FIELDS.map(([key, label]) => {
        const value = creativeValue(data[key]);
        if (!value) return null;
        return (
          <div key={key} className={value.length > 80 ? "sm:col-span-2" : undefined}>
            <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
            <dd className="mt-1 break-words whitespace-pre-wrap text-cream">
              {/^https?:\/\//i.test(value) ? (
                <a href={value} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-4">
                  {value}
                </a>
              ) : (
                value
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function SubmissionDetail({ type, data }: { type: string; data: Record<string, unknown> }) {
  if (data._parseError) {
    return (
      <pre className="mt-4 overflow-x-auto border border-stone/20 bg-ink p-4 text-xs text-fog">
        {String(data._raw ?? "Invalid submission data")}
      </pre>
    );
  }
  if (type === "booking") return null;
  if (type === "contact") return <ContactSubmissionDetail data={data} />;
  if (type === "session") return <SessionSubmissionDetail data={data} />;
  if (isCreativeType(type)) return <CreativeSubmissionDetail data={data} />;
  return (
    <pre className="mt-4 overflow-x-auto border border-stone/20 bg-ink p-4 text-xs text-fog">
      {JSON.stringify(data, null, 2)}
    </pre>
  );
}

/** Public answers can start with =, +, - or @, which spreadsheets run as formulas. */
function csvSafe(cell: unknown): string {
  const text = String(cell);
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

function exportCsv(items: Submission[], type: string) {
  let header: string[] = [];
  let rows: string[][] = [];

  if (type === "booking") {
    header = ["Inquiry ID", "Submitted", "Status", "Name", "Email", "Phone", "Services", "Budget", "Date", "Location", "Vision", "Notes"];
    rows = items.filter((i) => i.type === "booking").map((item) => {
      const d = item.data;
      const services = asStringArray(d.serviceTypes).join("; ") || asString(d.serviceType) || "";
      return [
        formatInquiryId(item.id),
        item.createdAt,
        item.status,
        asString(d.fullName) ?? "",
        asString(d.email) ?? "",
        asString(d.phone) ?? "",
        services,
        asString(d.budgetRange) ?? "",
        asString(d.preferredDate) ?? "",
        asString(d.location) ?? "",
        (asString(d.projectVision) ?? asString(d.projectDetails) ?? "").replace(/\n/g, " "),
        item.notes,
      ];
    });
  } else if (type === "session") {
    header = ["ID", "Submitted", "Status", "Name", "Email", "Volume", "Role", "Instagram", "Notes"];
    rows = items.filter((i) => i.type === "session").map((item) => {
      const d = item.data;
      return [
        item.id,
        item.createdAt,
        item.status,
        asString(d.fullName) ?? asString(d.name) ?? "",
        asString(d.email) ?? "",
        asString(d.sessionVolumeTitle) ?? "",
        asString(d.role) ?? "",
        asString(d.instagram) ?? "",
        item.notes,
      ];
    });
  } else if (isCreativeType(type)) {
    const own = items.filter((i) => i.type === type);
    const columns = CREATIVE_FIELDS.filter(([key]) => own.some((i) => creativeValue(i.data[key])));
    header = ["ID", "Submitted", "Status", "Name", ...columns.map(([, label]) => label), "Notes"];
    rows = own.map((item) => [
      item.id,
      item.createdAt,
      item.status,
      asString(item.data.fullName) ?? "",
      ...columns.map(([key]) => creativeValue(item.data[key]).replace(/\n/g, " ")),
      item.notes,
    ]);
  } else {
    header = ["ID", "Submitted", "Status", "Name", "Email", "Subject", "Message", "Notes"];
    rows = items.filter((i) => i.type === "contact").map((item) => {
      const d = item.data;
      return [
        item.id,
        item.createdAt,
        item.status,
        asString(d.name) ?? "",
        asString(d.email) ?? "",
        asString(d.subject) ?? "",
        (asString(d.message) ?? "").replace(/\n/g, " "),
        item.notes,
      ];
    });
  }

  const csv = [header, ...rows]
    .map((row) => row.map((cell) => `"${csvSafe(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `eleve-${type}-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function AdminSubmissionsClient({ forcedType }: { forcedType?: "booking" | "session" | "contact" } = {}) {
  const searchParams = useSearchParams();
  const typeFilter = forcedType ?? searchParams.get("type");
  const statusFilter = searchParams.get("status");
  const focusId = searchParams.get("focus");
  const { toast } = useAdminToast();
  const [items, setItems] = useState<Submission[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const focusHandled = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (typeFilter) params.set("type", typeFilter);
      if (statusFilter) params.set("status", statusFilter);
      if (search.trim()) params.set("q", search.trim());
      const qs = params.toString();
      const url = qs ? `/api/admin/submissions?${qs}` : "/api/admin/submissions";
      const res = await adminFetch(url);
      if (!res.ok) throw new Error("Failed");
      const data = (await res.json()) as Submission[];
      setItems(data);
      setNoteDrafts(
        Object.fromEntries(data.map((item) => [item.id, item.notes || ""]))
      );
    } catch {
      setError("Could not load submissions.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [typeFilter, statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      load();
    }, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, search]);

  useEffect(() => {
    if (!focusId || focusHandled.current) return;
    const target = items.find((i) => i.id === focusId);
    if (!target) return;
    focusHandled.current = true;
    setExpanded(focusId);
    if (!target.read) void markRead(focusId, true);
    requestAnimationFrame(() => {
      document
        .getElementById(`submission-${focusId}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, focusId]);

  async function markRead(id: string, read: boolean) {
    const res = await adminFetch("/api/admin/submissions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, read }),
    });
    if (res.ok) load();
    else toast("Could not update read state.", "error");
  }

  async function updateStatus(id: string, status: string) {
    const res = await adminFetch("/api/admin/submissions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      toast("Status updated.");
      load();
    } else {
      toast("Status update failed.", "error");
    }
  }

  async function saveNotes(id: string) {
    const res = await adminFetch("/api/admin/submissions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, notes: noteDrafts[id] ?? "" }),
    });
    if (res.ok) toast("Notes saved.");
    else toast("Could not save notes.", "error");
  }

  async function remove(id: string) {
    if (!confirm("Delete this submission permanently?")) return;
    const res = await adminFetch("/api/admin/submissions", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      toast("Submission deleted.");
      load();
    } else {
      toast("Delete failed.", "error");
    }
  }

  async function toggleExpanded(item: Submission) {
    const next = expanded === item.id ? null : item.id;
    setExpanded(next);
    if (next && !item.read) {
      await markRead(item.id, true);
    }
  }

  const typeLabel = (type: string) => {
    if (type === "booking") return "Inquiry";
    if (type === "session") return "Session App";
    if (isCreativeType(type)) return CREATIVE_LABELS[type].badge;
    return "Contact";
  };

  const bookingSummary = (data: Record<string, unknown>) => {
    const services = asStringArray(data.serviceTypes);
    if (services.length > 0) return services.join(", ");
    return asString(data.serviceType);
  };

  const creativeFilter = isCreativeType(typeFilter) ? typeFilter : null;

  const pageTitle = creativeFilter
    ? CREATIVE_LABELS[creativeFilter].admin
    : typeFilter === "booking"
      ? "Booking CRM"
      : typeFilter === "session"
        ? "Session Applications"
        : typeFilter === "contact"
          ? "Contact Messages"
          : "All Submissions";

  const bookingsPage = osPage("bookings")!;
  const inboxPage = osPage("inbox")!;
  const isBookingMode = typeFilter === "booking";

  const chromeTitle = creativeFilter
    ? CREATIVE_LABELS[creativeFilter].admin
    : isBookingMode
    ? "Bookings"
    : typeFilter === "session"
      ? "Session Applications"
      : typeFilter === "contact"
        ? "Contact Messages"
        : "Inbox";

  const chromeEyebrow = isBookingMode
    ? osEyebrow("work", bookingsPage.question)
    : osEyebrow("work", inboxPage.question);

  const chromeDescription = isBookingMode
    ? bookingsPage.purpose
    : inboxPage.purpose;

  const channelMissing = (
    label: string,
    reason: string,
    required: string[]
  ): MissingMetric => ({
    label,
    reason,
    required,
    confidence: 0,
    unlockAfter: `Unlock after ${label} is connected.`,
    owner: METRIC_OWNERS.bookings,
    unlockHref: "/admin/qa",
  });

  const inboxChannels: OsCapability[] = [
    {
      id: "website",
      label: "Website",
      status: "live",
      summary: "Bookings, messages, and talent, casting and Muse applications land here.",
      href: "/admin/submissions",
    },
    {
      id: "instagram",
      label: "Instagram DM",
      status: "planned",
      summary: "IG messaging is not connected.",
      missing: channelMissing("Instagram DM", "No Instagram messaging connector.", [
        "Meta IG messaging API",
        "Thread sync into Inbox",
      ]),
    },
    {
      id: "facebook",
      label: "Facebook",
      status: "planned",
      summary: "Facebook Messenger is not connected.",
      missing: channelMissing("Facebook Messenger", "No FB Messenger connector.", [
        "Meta Messenger API",
        "Thread sync into Inbox",
      ]),
    },
    {
      id: "email",
      label: "Email",
      status: "planned",
      summary: "Inbound email is not mirrored into Inbox.",
      missing: channelMissing("Email", "No inbound email connector into this Inbox.", [
        "Inbound email sync",
        "Thread ↔ client linkage",
      ]),
    },
    {
      id: "sms",
      label: "SMS",
      status: "planned",
      summary: "SMS channel is not connected.",
      missing: channelMissing("SMS", "No SMS provider linked to Inbox.", [
        "SMS provider",
        "Number verification",
      ]),
    },
  ];

  const bookingListCapabilities: OsCapability[] = [
    {
      id: "list",
      label: "Booking list",
      status: "live",
      summary: "Every booking inquiry with stage, value, and command center.",
    },
    {
      id: "next",
      label: "Needs next",
      status: "live",
      summary: "Open a row for Timeline → Files — MissingMetric domains stay honest inside Command Center.",
    },
    {
      id: "payments",
      label: "Payments",
      status: "partial",
      summary: "Cash is owned by Financial Center — link from each booking.",
      href: "/admin/financial",
    },
  ];

  return (
    <AdminShell title={pageTitle}>
      <WorkspaceChrome
        eyebrow={chromeEyebrow}
        title={chromeTitle}
        description={chromeDescription}
        onRefresh={() => void load()}
        refreshing={loading}
        related={[
          { label: "Workboard", href: "/admin/workboard", desc: "Execute today" },
          { label: "Pipeline", href: "/admin/pipeline", desc: "Deals" },
          { label: "Clients", href: "/admin/crm", desc: "People" },
          { label: "Financial", href: "/admin/financial", desc: "Money" },
        ]}
      >
      <WorkspaceToolbar
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search name, email, message..."
      />

      {isBookingMode ? (
        <>
          <div className="mb-6 border border-accent/35 bg-accent/[0.04] px-4 py-3 text-sm text-fog">
            <span className="font-medium text-cream">Unreached lead policy:</span> contact by day{" "}
            {BOOKING_OUTREACH_SCHEDULE_DAYS[0]}, follow up around days{" "}
            {BOOKING_OUTREACH_SCHEDULE_DAYS.slice(1).join(" and ")}, then automatically archive after{" "}
            {UNREACHED_BOOKING_EXPIRY_DAYS} days. Move a lead to Qualified as soon as you connect.
            Archived leads remain searchable and recoverable.
          </div>
          <OsCapabilityGrid
            className="mb-8"
            title="Booking record"
            subtitle="One booking answers: what does this need next? Open a row for the full capability map."
            capabilities={bookingListCapabilities}
          />
        </>
      ) : (
        <OsCapabilityGrid
          className="mb-8"
          title="Channels"
          subtitle="Website forms are live. Other channels stay MissingMetric until connected."
          capabilities={inboxChannels}
        />
      )}

      <div className="mb-6 flex flex-wrap items-center gap-2">
        {!forcedType &&
          ["all", "booking", "contact", ...CREATIVE_TYPES, "session"].map((t) => (
          <a
            key={t}
            href={
              t === "all"
                ? `/admin/submissions${statusFilter ? `?status=${statusFilter}` : ""}`
                : `/admin/submissions?type=${t}${statusFilter ? `&status=${statusFilter}` : ""}`
            }
            className={`px-3 py-1.5 text-xs uppercase ${
              (t === "all" && !typeFilter) || typeFilter === t
                ? "bg-cream text-ink"
                : "border border-stone/50 text-fog"
            }`}
          >
            {t === "booking" ? "inquiries" : t}
          </a>
        ))}
        {(!forcedType && (typeFilter === "booking" || typeFilter === "contact" || !typeFilter)) && (
          <>
            <span className="mx-1 text-stone/50">|</span>
            {["all", ...INQUIRY_STATUSES].map((s) => (
              <a
                key={s}
                href={
                  s === "all"
                    ? `/admin/submissions${typeFilter ? `?type=${typeFilter}` : ""}`
                    : `/admin/submissions?${typeFilter ? `type=${typeFilter}&` : ""}status=${s}`
                }
                className={`px-3 py-1.5 text-xs uppercase ${
                  (s === "all" && !statusFilter) || statusFilter === s
                    ? "border border-accent/50 text-accent"
                    : "border border-stone/50 text-fog"
                }`}
              >
                {s === "all" ? "all status" : INQUIRY_STATUS_LABELS[s as InquiryStatus]}
              </a>
            ))}
          </>
        )}
        {creativeFilter && (
          <>
            <span className="mx-1 text-stone/50">|</span>
            {[{ id: "", label: "all status" }, ...CREATIVE_STATUSES[creativeFilter]].map((s) => (
              <a
                key={s.id || "all"}
                href={`/admin/submissions?type=${creativeFilter}${s.id ? `&status=${s.id}` : ""}`}
                className={`px-3 py-1.5 text-xs uppercase ${
                  (statusFilter ?? "") === s.id
                    ? "border border-accent/50 text-accent"
                    : "border border-stone/50 text-fog"
                }`}
              >
                {s.label}
              </a>
            ))}
          </>
        )}
        {(typeFilter === "session" || forcedType === "session") && (
          <>
            <span className="mx-1 text-stone/50">|</span>
            {["all", ...APPLICATION_STATUSES].map((s) => (
              <a
                key={s}
                href={
                  s === "all"
                    ? `/admin/applications`
                    : `/admin/applications?status=${s}`
                }
                className={`px-3 py-1.5 text-xs uppercase ${
                  (s === "all" && !statusFilter) || statusFilter === s
                    ? "border border-accent/50 text-accent"
                    : "border border-stone/50 text-fog"
                }`}
              >
                {s === "all" ? "all status" : APPLICATION_STATUS_LABELS[s as ApplicationStatus]}
              </a>
            ))}
          </>
        )}
        {(typeFilter === "booking" || typeFilter === "contact" || typeFilter === "session" || creativeFilter) && items.length > 0 && (
          <button
            type="button"
            onClick={() => {
              exportCsv(
                items,
                creativeFilter
                  ? creativeFilter
                  : typeFilter === "session"
                  ? "session"
                  : typeFilter === "contact"
                    ? "contact"
                    : "booking"
              );
            }}
            className="ml-auto border border-stone/50 px-3 py-1.5 text-xs text-fog uppercase hover:border-cream/40"
          >
            Export CSV
          </button>
        )}
      </div>

      {loading && items.length === 0 ? (
        <WorkspaceLoading rows={4} />
      ) : error && items.length === 0 ? (
        <WorkspaceError message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <WorkspaceEmpty
          title="No submissions yet"
          detail="Form responses appear here as they arrive. Check Forms hub if intake looks empty."
          actionHref="/admin/forms"
          actionLabel="Open forms hub"
        />
      ) : (
      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            id={`submission-${item.id}`}
            className={`border p-4 ${
              focusId === item.id
                ? "border-accent ring-1 ring-accent/40"
                : item.read
                  ? "border-stone/30"
                  : "border-accent/40 bg-charcoal/30"
            }`}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm text-cream">
                  <span
                    className={`inline-block rounded border px-2 py-0.5 text-[0.65rem] uppercase tracking-wide ${
                      TYPE_BADGE[item.type] || "border-stone/40 bg-stone/20 text-fog"
                    }`}
                  >
                    {typeLabel(item.type)}
                  </span>
                  {item.type === "booking" && (
                    <span className="text-xs text-muted">#{formatInquiryId(item.id)}</span>
                  )}
                  {typeof item.data.campaign === "string" && item.data.campaign && (
                    <span
                      className="rounded border border-accent/50 px-2 py-0.5 text-[0.65rem] text-accent"
                      title="Arrived through a seasonal campaign link"
                    >
                      {item.data.campaign}
                      {typeof item.data.campaignInterest === "string" && item.data.campaignInterest
                        ? ` · ${item.data.campaignInterest}`
                        : ""}
                    </span>
                  )}
                  {item.returningContact && (
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[0.65rem] text-amber-300">
                      Returning{item.contactSubmissionCount ? ` ×${item.contactSubmissionCount}` : ""}
                    </span>
                  )}
                  {item.type === "booking" && item.expiresAt && (
                    <span
                      className={cn(
                        "rounded border px-2 py-0.5 text-[0.65rem]",
                        (item.daysUntilExpiry ?? 0) <= 3
                          ? "border-amber-400/40 text-amber-200"
                          : "border-stone/40 text-fog"
                      )}
                      title={`Archives ${new Date(item.expiresAt).toLocaleDateString()}`}
                    >
                      {(item.daysUntilExpiry ?? 0) === 0
                        ? "Archives today"
                        : `Archives in ${item.daysUntilExpiry}d`}
                    </span>
                  )}
                  {!item.read && <span className="text-accent">· Unread</span>}
                </p>
                <p className="text-xs break-words text-muted">
                  <TimeStamp iso={item.createdAt} />
                  {typeof item.data.fullName === "string" && ` · ${item.data.fullName}`}
                  {typeof item.data.name === "string" && ` · ${item.data.name}`}
                  {typeof item.data.email === "string" && ` · ${item.data.email}`}
                  {item.type === "booking" && bookingSummary(item.data) &&
                    ` · ${bookingSummary(item.data)}`}
                  {item.type === "booking" && typeof item.data.budgetRange === "string" &&
                    ` · ${item.data.budgetRange}`}
                </p>
                {(item.type === "booking" || item.type === "contact") && (
                  <select
                    value={normalizeInquiryStatus(item.status)}
                    onChange={(e) => updateStatus(item.id, e.target.value as InquiryStatus)}
                    className={cn(
                      "mt-2 border bg-charcoal px-2 py-1 text-xs",
                      INQUIRY_STATUS_COLORS[normalizeInquiryStatus(item.status)] ||
                        "border-stone/50 text-cream"
                    )}
                    aria-label="Inquiry status"
                  >
                    {INQUIRY_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {INQUIRY_STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                )}
                {isCreativeType(item.type) && (
                  <select
                    value={item.status}
                    onChange={(e) => updateStatus(item.id, e.target.value)}
                    className="mt-2 border border-stone/50 bg-charcoal px-2 py-1 text-xs text-cream"
                    aria-label={`${CREATIVE_LABELS[item.type].badge} application status`}
                  >
                    {CREATIVE_STATUSES[item.type].map((status) => (
                      <option key={status.id} value={status.id}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                )}
                {item.type === "session" && (
                  <select
                    value={item.status}
                    onChange={(e) => updateStatus(item.id, e.target.value as ApplicationStatus)}
                    className={cn(
                      "mt-2 border bg-charcoal px-2 py-1 text-xs",
                      APPLICATION_STATUS_COLORS[item.status as ApplicationStatus] ||
                        "border-stone/50 text-cream"
                    )}
                    aria-label="Application status"
                  >
                    {APPLICATION_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {APPLICATION_STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-stone/20 pt-3 sm:shrink-0 sm:border-0 sm:pt-0">
                <button
                  type="button"
                  onClick={() => toggleExpanded(item)}
                  className="inline-flex min-h-9 items-center text-xs text-accent"
                >
                  {expanded === item.id ? "Hide" : "View"}
                </button>
                {!item.read && (
                  <button
                    type="button"
                    onClick={() => markRead(item.id, true)}
                    className="inline-flex min-h-9 items-center text-xs text-fog"
                  >
                    Mark read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => remove(item.id)}
                  className="inline-flex min-h-9 items-center text-xs text-red-400"
                >
                  Delete
                </button>
              </div>
            </div>
            {expanded === item.id && (
              <>
                <SubmissionDetail type={item.type} data={item.data} />
                {item.type === "booking" && (
                  <BookingCommandCenter
                    compact
                    submissionId={item.id}
                    status={item.status}
                    data={item.data}
                    notes={noteDrafts[item.id] ?? item.notes}
                    email={
                      (typeof item.data.email === "string" && item.data.email) ||
                      undefined
                    }
                    returning={item.returningContact}
                    createdAt={item.createdAt}
                    onStatusChange={(s) =>
                      void updateStatus(item.id, s as InquiryStatus)
                    }
                    onNotesChange={(n) =>
                      setNoteDrafts((prev) => ({ ...prev, [item.id]: n }))
                    }
                    onDataRefresh={(d) => {
                      setItems((prev) =>
                        prev.map((row) => (row.id === item.id ? { ...row, data: d } : row))
                      );
                    }}
                  />
                )}
                <div className="mt-4 border-t border-stone/20 pt-4 text-xs text-muted">
                  <p>
                    <span className="uppercase tracking-wide">Received</span>{" "}
                    <TimeStamp iso={item.createdAt} showUtc className="text-fog" />
                  </p>
                  {(item.ipAddress || item.userAgent) && (
                    <p className="mt-1 break-all">
                      <span className="uppercase tracking-wide">Spam review</span>{" "}
                      <span className="text-fog">
                        IP {item.ipAddress || "unknown"}
                        {item.userAgent ? ` · ${item.userAgent}` : ""}
                      </span>
                    </p>
                  )}
                </div>
                {item.type !== "booking" && (
                  <div className="mt-4 border-t border-stone/20 pt-4">
                    <label className="mb-2 block text-xs tracking-wide text-muted uppercase">
                      Internal notes
                    </label>
                    <textarea
                      value={noteDrafts[item.id] ?? ""}
                      onChange={(e) =>
                        setNoteDrafts({ ...noteDrafts, [item.id]: e.target.value })
                      }
                      rows={3}
                      className="w-full border border-stone/40 bg-charcoal px-3 py-2 text-sm text-cream"
                      placeholder="Private notes — not visible to client"
                    />
                    <button
                      type="button"
                      onClick={() => saveNotes(item.id)}
                      className="mt-2 border border-stone/50 px-3 py-1.5 text-xs text-fog uppercase hover:text-cream"
                    >
                      Save notes
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        ))}
      </div>
      )}
      </WorkspaceChrome>
    </AdminShell>
  );
}
