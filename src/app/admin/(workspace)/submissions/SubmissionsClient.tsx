"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { adminFetch } from "@/lib/admin-fetch";
import { AdminShell } from "@/components/admin/AdminShell";
import { TimeStamp } from "@/components/admin/TimeStamp";
import { useAdminToast } from "@/components/admin/AdminToast";
import {
  WorkspaceButton,
  WorkspaceChrome,
  WorkspaceEmpty,
  WorkspaceError,
  WorkspaceLoading,
  WorkspaceToolbar,
} from "@/components/admin/os/WorkspaceFrame";
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_LABELS,
  INQUIRY_STATUSES,
  INQUIRY_STATUS_LABELS,
  normalizeInquiryStatus,
} from "@/lib/types";
import { CREATIVE_LABELS, CREATIVE_STATUSES, CREATIVE_TYPES, isCreativeType } from "@/lib/creative-applications";
import { cn } from "@/lib/utils";
import { formatInquiryId } from "@/lib/booking";
import { bookingDetailHref } from "@/lib/admin-operations";
import {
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
      <dt className="text-xs text-muted">{label}</dt>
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
        <dt className="text-xs text-muted">Message</dt>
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
        <dt className="text-xs text-muted">Portfolio</dt>
        <dd className="text-cream break-all">{asString(data.portfolioLink) ?? "—"}</dd>
      </div>
      <div className="sm:col-span-2">
        <dt className="text-xs text-muted">Why participate</dt>
        <dd className="mt-1 whitespace-pre-wrap text-cream">
          {asString(data.whyParticipate) ?? "—"}
        </dd>
      </div>
      <div className="sm:col-span-2">
        <dt className="text-xs text-muted">Theme fit</dt>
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
            <dt className="text-xs text-muted">{label}</dt>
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
  const router = useRouter();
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
    if (target.type === "booking") {
      router.replace(bookingDetailHref(focusId));
      return;
    }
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
    if (type === "booking") return "Booking";
    if (type === "session") return "Sessions";
    if (isCreativeType(type)) return CREATIVE_LABELS[type].badge;
    return "Message";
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
      ? "Bookings"
      : typeFilter === "session"
        ? "Sessions applications"
        : typeFilter === "contact"
          ? "Messages"
          : "All Submissions";
  const isBookingMode = typeFilter === "booking";

  const chromeTitle = creativeFilter
    ? CREATIVE_LABELS[creativeFilter].admin
    : isBookingMode
    ? "Bookings"
    : typeFilter === "session"
      ? "Sessions applications"
      : typeFilter === "contact"
        ? "Messages"
        : "Inbox";

  const stages: readonly { id: string; label: string }[] = creativeFilter
    ? CREATIVE_STATUSES[creativeFilter]
    : typeFilter === "session"
      ? APPLICATION_STATUSES.map((id) => ({ id, label: APPLICATION_STATUS_LABELS[id] }))
      : typeFilter === "booking" || typeFilter === "contact"
        ? INQUIRY_STATUSES.map((id) => ({ id, label: INQUIRY_STATUS_LABELS[id] }))
        : [];

  return (
    <AdminShell title={pageTitle}>
      <WorkspaceChrome
        title={chromeTitle}
        description={isBookingMode ? `New inquiries archive themselves after ${UNREACHED_BOOKING_EXPIRY_DAYS} days if you never reply. Move one to Qualified once you’ve talked.` : undefined}
        onRefresh={() => void load()}
        refreshing={loading}
      >
      <WorkspaceToolbar
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search name, email, message..."
      />

      <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        {forcedType ? null : (
          <nav aria-label="Kind" className="flex flex-wrap gap-x-5 gap-y-1">
            {["", "booking", "contact", ...CREATIVE_TYPES, "session"].map((t) => (
              <Link
                key={t || "all"}
                href={t ? `/admin/submissions?type=${t}` : "/admin/submissions"}
                aria-current={(typeFilter ?? "") === t ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-10 items-center border-b-2",
                  (typeFilter ?? "") === t ? "border-cream" : "border-transparent text-fog hover:text-cream"
                )}
              >
                {t === "" ? "Everything" : t === "booking" ? "Bookings" : t === "contact" ? "Messages" : t === "session" ? "Sessions" : isCreativeType(t) ? CREATIVE_LABELS[t].badge : t}
              </Link>
            ))}
          </nav>
        )}
        <div className="flex gap-3 sm:ml-auto">
          {stages.length ? (
            <select
              value={statusFilter ?? ""}
              onChange={(e) => {
                const next = new URLSearchParams();
                if (typeFilter) next.set("type", typeFilter);
                if (e.target.value) next.set("status", e.target.value);
                router.push(`/admin/submissions?${next}`);
              }}
              aria-label="Stage"
              className="w-auto! py-2!"
            >
              <option value="">Any stage</option>
              {stages.map((stage) => (
                <option key={stage.id} value={stage.id}>{stage.label}</option>
              ))}
            </select>
          ) : null}
          {typeFilter && items.length > 0 ? (
            <WorkspaceButton onClick={() => exportCsv(items, typeFilter)}>Download list</WorkspaceButton>
          ) : null}
        </div>
      </div>

      {loading && items.length === 0 ? (
        <WorkspaceLoading rows={4} />
      ) : error && items.length === 0 ? (
        <WorkspaceError message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <WorkspaceEmpty
          title={search || statusFilter ? "Nothing matches" : "Nothing here yet"}
          detail="Everything people send through the site lands here."
        />
      ) : (
      <div className="border-t border-cream">
        {items.map((item) => {
          const name = asString(item.data.fullName) || asString(item.data.name) || asString(item.data.email) || "No name given";
          const rowStages: readonly { id: string; label: string }[] = isCreativeType(item.type)
            ? CREATIVE_STATUSES[item.type]
            : item.type === "session"
              ? APPLICATION_STATUSES.map((id) => ({ id, label: APPLICATION_STATUS_LABELS[id] }))
              : INQUIRY_STATUSES.map((id) => ({ id, label: INQUIRY_STATUS_LABELS[id] }));
          const inquiry = item.type === "booking" || item.type === "contact";
          const extra = [
            item.type === "booking" ? bookingSummary(item.data) : "",
            item.type === "booking" ? asString(item.data.budgetRange) : "",
            asString(item.data.campaign),
            item.returningContact ? "Has written before" : "",
            item.type === "booking" && item.expiresAt
              ? item.daysUntilExpiry
                ? `Archives in ${item.daysUntilExpiry} days`
                : "Archives today"
              : "",
          ].filter(Boolean);
          return (
          <div
            key={item.id}
            id={`submission-${item.id}`}
            className={cn("border-b border-stone py-5", focusId === item.id && "bg-charcoal px-4")}
          >
            <div className="grid gap-4 md:grid-cols-[1fr_13rem_auto] md:items-center md:gap-8">
              <div className="min-w-0">
                <p className="flex items-center gap-3 text-xl">
                  {item.read ? null : <span className="shrink-0 bg-accent px-2 text-sm leading-6">New</span>}
                  <span className="min-w-0 truncate">{name}</span>
                </p>
                <p className="mt-1 text-sm break-words text-fog">
                  {typeLabel(item.type)}, <TimeStamp iso={item.createdAt} />
                  {asString(item.data.email) ? ` · ${asString(item.data.email)}` : ""}
                </p>
                {extra.length ? <p className="mt-1 text-sm break-words">{extra.join(" · ")}</p> : null}
              </div>
              <select
                value={inquiry ? normalizeInquiryStatus(item.status) : item.status}
                onChange={(e) => void updateStatus(item.id, e.target.value)}
                aria-label={`Stage for ${name}`}
                className="py-2!"
              >
                {rowStages.map((stage) => (
                  <option key={stage.id} value={stage.id}>{stage.label}</option>
                ))}
              </select>
              <div className="flex items-center gap-5 text-sm">
                {item.type === "booking" ? (
                  <Link href={bookingDetailHref(item.id)} className="inline-flex min-h-11 items-center underline underline-offset-4">
                    Open
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleExpanded(item)}
                    aria-expanded={expanded === item.id}
                    className="inline-flex min-h-11 items-center underline underline-offset-4"
                  >
                    {expanded === item.id ? "Hide" : "View"}
                  </button>
                )}
                <button type="button" onClick={() => remove(item.id)} className="inline-flex min-h-11 items-center text-red-400">
                  Delete
                </button>
              </div>
            </div>
            {expanded === item.id && (
              <>
                <SubmissionDetail type={item.type} data={item.data} />
                <div className="mt-4 border-t border-stone/20 pt-4 text-xs text-muted">
                  <p>
                    <span className="uppercase tracking-wide">Received</span>{" "}
                    <TimeStamp iso={item.createdAt} showUtc className="text-fog" />
                  </p>
                  {(item.ipAddress || item.userAgent) && (
                    <p className="mt-1 break-all">
                      <span className="uppercase tracking-wide">Sent from</span>{" "}
                      <span className="text-fog">
                        IP {item.ipAddress || "unknown"}
                        {item.userAgent ? ` · ${item.userAgent}` : ""}
                      </span>
                    </p>
                  )}
                </div>
                {item.type !== "booking" && (
                  <div className="mt-4 border-t border-stone/20 pt-4">
                    <label className="mb-2 block text-xs text-muted ">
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
                      className="mt-2 border border-stone/50 px-3 py-1.5 text-xs text-fog hover:text-cream"
                    >
                      Save notes
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
          );
        })}
      </div>
      )}
      </WorkspaceChrome>
    </AdminShell>
  );
}
