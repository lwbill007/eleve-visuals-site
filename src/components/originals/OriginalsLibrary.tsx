"use client";

import { useState } from "react";
import { LibraryGrid } from "@/components/originals/LibraryGrid";
import { ProductionBillboard } from "@/components/originals/ProductionBillboard";
import type { LibraryItem } from "@/lib/productions";

function Filter({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (v: string) => void }) {
  if (options.length < 2) return null;
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-x-6">
      {["All", ...options].map((o) => (
        <button
          key={o}
          type="button"
          aria-pressed={value === o}
          onClick={() => onChange(o)}
          className={`min-h-11 border-b text-sm ${value === o ? "border-accent text-cream" : "border-transparent text-fog hover:text-cream"}`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

/** A small library shows each production full width; a longer one becomes a poster grid. */
const BILLBOARD_LIMIT = 6;

/** Only offers filters that match something, so a small library never shows empty categories. */
export function OriginalsLibrary({ items }: { items: LibraryItem[] }) {
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("All");
  const shown = items.filter((i) => (category === "All" || i.category === category) && (status === "All" || i.status === status));
  return (
    <>
      <div className="gutter space-y-1">
        <Filter label="Type of production" options={[...new Set(items.map((i) => i.category))]} value={category} onChange={setCategory} />
        <Filter label="Status" options={[...new Set(items.map((i) => i.status))]} value={status} onChange={setStatus} />
      </div>
      {shown.length === 0 ? (
        <p className="gutter body-lg mt-10" role="status">Nothing matches those filters yet.</p>
      ) : items.length > BILLBOARD_LIMIT ? (
        <div className="gutter"><LibraryGrid items={shown} /></div>
      ) : (
        shown.map((item) => <ProductionBillboard key={item.slug} item={item} />)
      )}
    </>
  );
}
