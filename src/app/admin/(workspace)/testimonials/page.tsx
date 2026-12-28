"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import { AdminPageHeader } from "@/components/admin/os/AdminOSComponents";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminField, AdminInput, AdminTextarea, ImageUpload } from "@/components/admin/AdminForm";
import type { TestimonialDTO } from "@/lib/types";
import { useUploadsActive } from "@/lib/upload-tracker";
import { confirmNamedDestructive } from "@/lib/admin-confirm";

export default function AdminTestimonialsPage() {
  const [items, setItems] = useState<TestimonialDTO[]>([]);
  const [editing, setEditing] = useState<Partial<TestimonialDTO> | null>(null);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const uploadsActive = useUploadsActive();

  async function load() {
    const res = await adminFetch("/api/admin/testimonials");
    if (res.ok) setItems(await res.json());
  }

  useEffect(() => {
    load();
  }, []);

  async function save() {
    if (!editing || saving || uploadsActive) return;
    const errors: Record<string, string> = {};
    if (!editing.quote?.trim()) errors.quote = "Testimonial quote is required.";
    if (!editing.name?.trim()) errors.name = "Client name is required.";
    if (editing.image && !editing.imageAlt?.trim()) {
      errors.imageAlt = "Add alt text for the client photo.";
    }
    setValidationErrors(errors);
    if (Object.keys(errors).length > 0) {
      setMessage("Fix the highlighted fields before saving.");
      return;
    }
    setSaving(true);
    setMessage("");
    const isNew = !editing.id;
    const url = isNew ? "/api/admin/testimonials" : `/api/admin/testimonials/${editing.id}`;
    const method = isNew ? "POST" : "PUT";
    const res = await adminFetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });
    setMessage(res.ok ? "Saved." : "Save failed.");
    if (res.ok) setEditing(null);
    setSaving(false);
    load();
  }

  async function remove(item: TestimonialDTO) {
    if (!confirmNamedDestructive("testimonial", item.name)) return;
    const res = await adminFetch(`/api/admin/testimonials/${item.id}`, { method: "DELETE" });
    if (!res.ok) {
      setMessage("Delete failed.");
      return;
    }
    load();
  }

  async function reorder(id: string, direction: -1 | 1) {
    const index = items.findIndex((i) => i.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    const order = next.map((item, sortOrder) => ({ id: item.id, sortOrder }));
    const res = await adminFetch("/api/admin/testimonials/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order }),
    });
    if (res.ok) load();
  }

  return (
    <AdminShell title="Testimonials">
      <AdminPageHeader title="Reviews" description="Client quotes shown on the site." />
      <div className="mb-6 flex justify-end">
        <button
          type="button"
          onClick={() => {
            setValidationErrors({});
            setEditing({ quote: "", name: "", role: "", image: null, imageAlt: "", featured: false, published: true, sortOrder: 0 });
          }}
          className="bg-cream px-4 py-2 text-xs text-ink "
        >
          Add Testimonial
        </button>
      </div>

      {editing && (
        <div className="mb-8 border border-stone/30 p-6">
          <div className="space-y-4">
            <AdminField label="Quote" error={validationErrors.quote}>
              <AdminTextarea
                value={editing.quote || ""}
                onChange={(e) => setEditing({ ...editing, quote: e.target.value })}
              />
            </AdminField>
            <div className="grid gap-4 md:grid-cols-2">
              <AdminField label="Name" error={validationErrors.name}>
                <AdminInput
                  value={editing.name || ""}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
              </AdminField>
              <AdminField label="Role">
                <AdminInput
                  value={editing.role || ""}
                  onChange={(e) => setEditing({ ...editing, role: e.target.value })}
                />
              </AdminField>
            </div>
            <ImageUpload
              label="Client photo (optional)"
              value={editing.image || null}
              onChange={(url) => setEditing({ ...editing, image: url })}
            />
            <AdminField label="Client Photo Alt Text" error={validationErrors.imageAlt}>
              <AdminInput
                value={editing.imageAlt || ""}
                onChange={(e) => setEditing({ ...editing, imageAlt: e.target.value })}
              />
            </AdminField>
            <AdminField label="Featured on homepage"
              hint="Shows in the Client Words section on the homepage. Must also be Published."
            >
              <label className="flex items-center gap-2 text-sm text-fog">
                <input
                  type="checkbox"
                  checked={!!editing.featured}
                  onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                />
                Feature this testimonial on the homepage
              </label>
            </AdminField>
            <label className="flex items-center gap-2 text-sm text-fog">
              <input
                type="checkbox"
                checked={editing.published !== false}
                onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
              />
              Published
            </label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={save}
                disabled={saving || uploadsActive}
                className="bg-cream px-5 py-2 text-xs text-ink disabled:opacity-50"
              >
                {uploadsActive ? "Wait for uploads…" : saving ? "Saving..." : "Save"}
              </button>
              <button type="button" onClick={() => setEditing(null)} className="text-xs text-fog">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="flex items-start gap-3 border border-stone/30 p-4">
            <div className="flex shrink-0 flex-col gap-1">
              <button type="button" onClick={() => reorder(item.id, -1)} className="text-xs text-fog">↑</button>
              <button type="button" onClick={() => reorder(item.id, 1)} className="text-xs text-fog">↓</button>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-cream">&ldquo;{item.quote}&rdquo;</p>
              <p className="mt-2 text-xs text-muted">
                — {item.name}, {item.role}
                {item.featured && " · Featured"}
              </p>
              <div className="mt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setValidationErrors({});
                    setEditing(item);
                  }}
                  className="text-xs text-accent"
                >
                  Edit
                </button>
                <button type="button" onClick={() => remove(item)} className="text-xs text-red-400">
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <p className="py-12 text-center text-fog">No testimonials yet.</p>
        )}
      </div>
      {message && <p className="mt-6 text-sm text-accent">{message}</p>}
    </AdminShell>
  );
}
