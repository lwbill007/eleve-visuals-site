"use client";

import { useState } from "react";
import Link from "next/link";
import { WorkspaceChrome, WorkspaceEmpty, WorkspaceToolbar } from "@/components/admin/os/WorkspaceFrame";
import { INQUIRY_STATUS_LABELS, type ProductionStatus } from "@/lib/booking-pipeline";

export interface ClientRow {
  name: string;
  email: string;
  phone: string;
  instagram: string;
  bookings: number;
  applications: number;
  contacts: number;
  verifiedRevenueCents: number;
  lastActivity: string;
  pipelineStage: ProductionStatus | null;
}

const KINDS = { all: "Everyone", bookings: "Asked to book", applications: "Applied to Sessions", contacts: "Messaged or applied" } as const;

function did(c: ClientRow) {
  const count = (n: number, one: string, many: string) => (n ? `${n} ${n === 1 ? one : many}` : "");
  return [
    count(c.bookings, "booking", "bookings"),
    count(c.applications, "Sessions application", "Sessions applications"),
    count(c.contacts, "message or application", "messages or applications"),
  ]
    .filter(Boolean)
    .join(", ");
}

export function CRMClient({ contacts }: { contacts: ClientRow[] }) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<keyof typeof KINDS>("all");
  const [byName, setByName] = useState(false);
  const q = query.trim().toLowerCase();
  const rows = contacts
    .filter((c) => kind === "all" || c[kind] > 0)
    .filter((c) => !q || `${c.name} ${c.email} ${c.phone} ${c.instagram}`.toLowerCase().includes(q));
  if (byName) rows.sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email));

  return (
    <WorkspaceChrome title="Clients" description="Everyone who has booked, applied or written to you.">
      <WorkspaceToolbar search={query} onSearch={setQuery} searchPlaceholder="Search name, email, phone">
        <select value={kind} onChange={(e) => setKind(e.target.value as keyof typeof KINDS)} aria-label="Show" className="sm:w-auto!">
          {Object.entries(KINDS).map(([id, label]) => (
            <option key={id} value={id}>{label}</option>
          ))}
        </select>
        <select value={byName ? "name" : "recent"} onChange={(e) => setByName(e.target.value === "name")} aria-label="Order" className="sm:w-auto!">
          <option value="recent">Newest first</option>
          <option value="name">A to Z</option>
        </select>
      </WorkspaceToolbar>

      {rows.length === 0 ? (
        <WorkspaceEmpty
          title={contacts.length ? "Nobody matches" : "No clients yet"}
          detail={contacts.length ? "Try another name or show everyone." : "People appear here when they send any form on the site."}
        />
      ) : (
        <ul className="border-t border-cream">
          {rows.map((c) => (
            <li key={c.email} className="border-b border-stone">
              <Link
                href={`/admin/crm/${encodeURIComponent(c.email)}`}
                className="group grid gap-x-6 gap-y-1 py-4 md:grid-cols-[1.4fr_1.4fr_auto] md:items-baseline"
              >
                <span className="min-w-0">
                  <span className="block truncate text-lg group-hover:underline group-hover:underline-offset-4">{c.name || c.email}</span>
                  <span className="block truncate text-sm text-fog">{c.email}</span>
                </span>
                <span className="text-sm">
                  {did(c)}
                  {c.pipelineStage ? <span className="block text-fog">Stage: {INQUIRY_STATUS_LABELS[c.pipelineStage]}</span> : null}
                </span>
                <span className="text-sm text-fog md:text-right">
                  {c.verifiedRevenueCents > 0 ? <span className="block text-cream">${(c.verifiedRevenueCents / 100).toLocaleString("en-US")} paid</span> : null}
                  Last heard {new Date(c.lastActivity).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </WorkspaceChrome>
  );
}
