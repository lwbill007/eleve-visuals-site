"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import { useAdminToast } from "@/components/admin/AdminToast";
import {
  WorkspaceChrome,
  WorkspaceEmpty,
  WorkspaceError,
  WorkspaceLoading,
  WorkspaceToolbar,
} from "@/components/admin/os/WorkspaceFrame";
import { cn } from "@/lib/utils";
import {
  bookingDetailHref,
  type AdminPipelineColumn,
} from "@/lib/admin-operations";
import { PIPELINE_STAGES, type ProductionStatus } from "@/lib/booking-pipeline";

export function PipelineClient() {
  const { toast } = useAdminToast();
  const [columns, setColumns] = useState<AdminPipelineColumn[]>([]);
  const [dragging, setDragging] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [staleOnly, setStaleOnly] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminFetch("/api/admin/os/pipeline");
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setColumns(data.columns ?? []);
    } catch {
      setError("Could not load pipeline.");
      setColumns([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function moveItem(itemId: string, newStatus: ProductionStatus) {
    setBusyId(itemId);
    try {
      const res = await adminFetch("/api/admin/submissions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: itemId, status: newStatus }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Update failed.");
      }
      toast("Stage changed.");
      await load();
    } catch (moveError) {
      toast(moveError instanceof Error ? moveError.message : "Update failed.", "error");
    } finally {
      setBusyId(null);
    }
  }

  function onDrop(columnId: ProductionStatus) {
    if (dragging) {
      void moveItem(dragging, columnId);
      setDragging(null);
    }
  }

  const filteredColumns = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return columns.map((col) => ({
      ...col,
      items: col.items.filter((item) => {
        if (staleOnly && (item.ageDays ?? 0) < 3) return false;
        if (!needle) return true;
        return (
          item.name.toLowerCase().includes(needle) ||
          item.email.toLowerCase().includes(needle) ||
          item.service.toLowerCase().includes(needle)
        );
      }),
    }));
  }, [columns, q, staleOnly]);

  const totalItems = columns.reduce((s, c) => s + c.items.length, 0);

  return (
    <WorkspaceChrome
      title="Pipeline"
      description="Every booking inquiry by stage. Drag a card, or use its menu, to move it."
      onRefresh={() => void load()}
      refreshing={loading}
    >
      <WorkspaceToolbar search={q} onSearch={setQ} searchPlaceholder="Search inquiries">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={staleOnly} onChange={(e) => setStaleOnly(e.target.checked)} />
          Quiet for 3 days or more
        </label>
      </WorkspaceToolbar>

      {loading && totalItems === 0 ? (
        <WorkspaceLoading rows={3} />
      ) : error ? (
        <WorkspaceError message={error} onRetry={() => void load()} />
      ) : totalItems === 0 ? (
        <WorkspaceEmpty title="No inquiries yet" detail="When someone sends the booking form, they show up here." />
      ) : (
        <div className="-mx-4 flex overflow-x-auto px-4 pb-6 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
          {filteredColumns.map((col) => (
            <section
              key={col.id}
              className="w-72 shrink-0 border-l border-stone px-4 first:border-l-0 first:pl-0"
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => onDrop(col.id)}
            >
              <h2 className="flex items-baseline justify-between border-b border-cream pb-2 font-display text-2xl">
                {col.label} <span className="font-body text-sm text-fog">{col.items.length}</span>
              </h2>
              <ul className="min-h-48">
                {col.items.map((item) => (
                  <li
                    key={item.id}
                    draggable
                    onDragStart={() => setDragging(item.id)}
                    onDragEnd={() => setDragging(null)}
                    className={cn("cursor-grab border-b border-stone py-4 active:cursor-grabbing", busyId === item.id && "opacity-60")}
                  >
                    <Link href={bookingDetailHref(item.id)} className="group block">
                      <span className="block text-lg group-hover:underline group-hover:underline-offset-4">{item.name}</span>
                      {item.service ? <span className="block text-sm">{item.service}</span> : null}
                      <span className="block text-sm text-fog">
                        {item.ageDays ? `Last change ${item.ageDays} ${item.ageDays === 1 ? "day" : "days"} ago` : "Changed today"}
                      </span>
                    </Link>
                    <select
                      value={col.id}
                      disabled={busyId === item.id}
                      onChange={(event) => void moveItem(item.id, event.target.value as ProductionStatus)}
                      className="mt-3 px-2! py-1.5! text-sm"
                      aria-label={`Move ${item.name} to stage`}
                    >
                      {PIPELINE_STAGES.map((stage) => (
                        <option key={stage.id} value={stage.id}>{stage.label}</option>
                      ))}
                    </select>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </WorkspaceChrome>
  );
}
