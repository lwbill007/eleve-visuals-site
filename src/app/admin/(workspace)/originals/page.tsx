"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AdminField, AdminInput, AdminSelect, AdminTextarea, GalleryUpload, ImageUpload, SaveBar,
} from "@/components/admin/AdminForm";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { AdminPageHeader } from "@/components/admin/os/AdminOSComponents";
import { AdminShell } from "@/components/admin/AdminShell";
import { useAdminToast } from "@/components/admin/AdminToast";
import { adminFetch } from "@/lib/admin-fetch";
import { PRODUCTION_CATEGORIES, PRODUCTION_STATUSES, blankProduction, type Production } from "@/lib/productions";
import { slugifySessionTitle } from "@/lib/session-volume";

const button = "min-h-10 border border-stone/60 px-4 text-xs text-fog hover:text-cream disabled:opacity-40";

/** Edits a list of small records as rows of plain inputs. */
function Rows<T extends object>({ title, rows, fields, blank, onChange }: {
  title: string;
  rows: T[];
  fields: { key: keyof T & string; label: string }[];
  blank: () => T;
  onChange: (rows: T[]) => void;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-sm text-cream">{title}</legend>
      {rows.map((row, i) => (
        <div key={i} className="grid gap-2 border-b border-stone/40 pb-3 sm:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
          {fields.map((f) => (
            <input
              key={f.key}
              aria-label={`${title} ${i + 1}: ${f.label}`}
              placeholder={f.label}
              value={String(row[f.key] ?? "")}
              onChange={(e) => onChange(rows.map((r, j) => (j === i ? { ...r, [f.key]: e.target.value } : r)))}
            />
          ))}
          <button type="button" className={button} onClick={() => onChange(rows.filter((_, j) => j !== i))}>Remove</button>
        </div>
      ))}
      <button type="button" className={button} onClick={() => onChange([...rows, blank()])}>Add</button>
    </fieldset>
  );
}

export default function AdminOriginalsPage() {
  const { toast } = useAdminToast();
  const [items, setItems] = useState<Production[] | null>(null);
  /** What was on the server when this page loaded, so a credit published meanwhile is not overwritten. */
  const [loaded, setLoaded] = useState<Production[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    adminFetch("/api/admin/content?key=originals")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("load failed"))))
      .then((body: { value: Production[] }) => { setItems(body.value); setLoaded(body.value); })
      .catch(() => setLoadError(true));
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (!items) {
    return (
      <AdminShell title="ÉLEVÉ Originals">
        {loadError ? <p role="alert" className="text-sm text-red-300">Could not load productions. Refresh to try again.</p> : <AdminPageSkeleton />}
      </AdminShell>
    );
  }

  const change = (next: Production[]) => { setItems(next); setDirty(true); setMessage("Unsaved changes."); };
  const patch = (id: string, part: Partial<Production>) => change(items.map((p) => (p.id === id ? { ...p, ...part } : p)));
  const move = (index: number, by: number) => {
    const next = [...items];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item);
    change(next);
  };

  async function save() {
    if (!items) return;
    setSaving(true);
    try {
      const res = await adminFetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "originals", value: items, base: loaded }),
      });
      if (res.ok) {
        const fresh = (await adminFetch("/api/admin/content?key=originals").then((r) => r.json())) as { value: Production[] };
        setItems(fresh.value);
        setLoaded(fresh.value);
        setDirty(false);
        setMessage("Saved.");
        toast("Originals saved.");
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { error?: string; path?: (string | number)[] };
      const [index, ...rest] = body.path ?? [];
      const bad = typeof index === "number" ? items[index] : undefined;
      if (bad) setOpenId(bad.id);
      setMessage(`Not saved. ${bad ? `${bad.title}${rest.length ? `, ${rest.join(" ")}` : ""}: ` : ""}${body.error ?? "Try again."}`);
    } catch {
      setMessage("Not saved. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell title="ÉLEVÉ Originals">
      <AdminPageHeader title="Productions" description="Films, editorials and documentaries, with their roles and credits." />
      <p className="mb-6 max-w-2xl text-sm text-fog">
        Productions appear on the site only when Published is on. Volumes of ÉLEVÉ Sessions show in the same library and are edited in{" "}
        <Link href="/admin/sessions" className="text-accent hover:underline">Volumes</Link>. Once a production has roles, find and invite people in{" "}
        <Link href="/admin/casting" className="text-accent hover:underline">Casting</Link>.
      </p>
      <button
        type="button"
        className={`${button} mb-6`}
        onClick={() => { const p = blankProduction(crypto.randomUUID()); change([p, ...items]); setOpenId(p.id); }}
      >
        Add a production
      </button>
      {items.length === 0 && <p className="text-sm text-fog">No productions yet.</p>}

      <ul className="space-y-4">
        {items.map((p, i) => (
          <li key={p.id} className="border border-stone/40 p-4 md:p-6">
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" aria-expanded={openId === p.id} onClick={() => setOpenId(openId === p.id ? null : p.id)} className="mr-auto min-h-10 text-left font-display text-2xl text-cream">
                {p.title}
              </button>
              <span className="text-xs text-fog">{p.status} · {p.published ? "Published" : "Hidden"}</span>
              <button type="button" className={button} disabled={i === 0} aria-label={`Move ${p.title} up`} onClick={() => move(i, -1)}>Up</button>
              <button type="button" className={button} disabled={i === items.length - 1} aria-label={`Move ${p.title} down`} onClick={() => move(i, 1)}>Down</button>
            </div>
            {openId === p.id && (
              <div className="mt-6 space-y-6">
                <div className="grid gap-5 md:grid-cols-2">
                  <AdminField label="Title">
                    <AdminInput
                      value={p.title}
                      onChange={(e) => {
                        const auto = p.slug.startsWith("untitled-") || p.slug === slugifySessionTitle(p.title);
                        patch(p.id, { title: e.target.value, ...(auto && !p.published ? { slug: slugifySessionTitle(e.target.value) || p.slug } : {}) });
                      }}
                    />
                  </AdminField>
                  <AdminField label="Web address" hint={`/originals/${p.slug}`}><AdminInput value={p.slug} onChange={(e) => patch(p.id, { slug: e.target.value })} /></AdminField>
                  <AdminField label="Type"><AdminSelect options={[...PRODUCTION_CATEGORIES]} value={p.category} onChange={(e) => patch(p.id, { category: e.target.value as Production["category"] })} /></AdminField>
                  <AdminField label="Status"><AdminSelect options={[...PRODUCTION_STATUSES]} value={p.status} onChange={(e) => patch(p.id, { status: e.target.value as Production["status"] })} /></AdminField>
                  <AdminField label="Genre"><AdminInput value={p.genre} onChange={(e) => patch(p.id, { genre: e.target.value })} /></AdminField>
                  <AdminField label="Release date" hint="As it should read, such as Spring 2027"><AdminInput value={p.releaseDate} onChange={(e) => patch(p.id, { releaseDate: e.target.value })} /></AdminField>
                  <AdminField label="Running time"><AdminInput value={p.runtime} onChange={(e) => patch(p.id, { runtime: e.target.value })} /></AdminField>
                  <AdminField label="One line"><AdminInput value={p.logline} onChange={(e) => patch(p.id, { logline: e.target.value })} /></AdminField>
                  <AdminField label="Trailer link" hint="YouTube or Vimeo"><AdminInput value={p.trailerUrl} onChange={(e) => patch(p.id, { trailerUrl: e.target.value })} /></AdminField>
                  <AdminField label="Full production link" hint="YouTube or Vimeo"><AdminInput value={p.filmUrl} onChange={(e) => patch(p.id, { filmUrl: e.target.value })} /></AdminField>
                </div>
                <AdminField label="Synopsis"><AdminTextarea value={p.synopsis} onChange={(e) => patch(p.id, { synopsis: e.target.value })} /></AdminField>
                <div className="grid gap-5 md:grid-cols-2">
                  <ImageUpload label="Poster (3:4)" value={p.poster} onChange={(poster) => patch(p.id, { poster })} />
                  <ImageUpload label="Sharing image (wide)" value={p.banner} onChange={(banner) => patch(p.id, { banner })} />
                </div>
                <AdminField label="Poster description" hint="For screen readers"><AdminInput value={p.posterAlt} onChange={(e) => patch(p.id, { posterAlt: e.target.value })} /></AdminField>
                <Rows title="Cast" rows={p.cast} blank={() => ({ name: "", role: "", profileSlug: "" })} onChange={(cast) => patch(p.id, { cast })}
                  fields={[{ key: "name", label: "Name" }, { key: "role", label: "Character or part" }, { key: "profileSlug", label: "Profile address (optional)" }]} />
                <Rows title="Crew and credits" rows={p.credits} blank={() => ({ name: "", role: "", profileSlug: "" })} onChange={(credits) => patch(p.id, { credits })}
                  fields={[{ key: "name", label: "Name" }, { key: "role", label: "Credit" }, { key: "profileSlug", label: "Profile address (optional)" }]} />
                <GalleryUpload label="Stills" images={p.gallery} onChange={(gallery) => patch(p.id, { gallery })} />
                <GalleryUpload label="Behind the scenes" images={p.bts} onChange={(bts) => patch(p.id, { bts })} />
                <AdminField label="Related productions" hint="Web addresses, separated by commas. Empty shows others of the same type.">
                  <AdminInput defaultValue={p.related.join(", ")} onBlur={(e) => patch(p.id, { related: e.target.value.split(",").map((v) => v.trim()).filter(Boolean) })} />
                </AdminField>
                <div className="space-y-5 border-t border-stone/40 pt-6">
                  <label className="flex min-h-11 items-center gap-3 text-sm text-cream">
                    <input type="checkbox" checked={p.casting.open} onChange={(e) => patch(p.id, { casting: { ...p.casting, open: e.target.checked } })} />
                    Casting is open (needs at least one role, and Published on)
                  </label>
                  <AdminField label="Apply by" hint="Closes at the end of this day, Pacific time. Empty means no deadline."><AdminInput type="date" value={p.casting.deadline} onChange={(e) => patch(p.id, { casting: { ...p.casting, deadline: e.target.value } })} /></AdminField>
                  <AdminField label="Casting notes"><AdminTextarea value={p.casting.notes} onChange={(e) => patch(p.id, { casting: { ...p.casting, notes: e.target.value } })} /></AdminField>
                  <Rows title="Roles" rows={p.casting.roles} blank={() => ({ id: crypto.randomUUID(), title: "", description: "", compensation: "" })} onChange={(roles) => patch(p.id, { casting: { ...p.casting, roles } })}
                    fields={[{ key: "title", label: "Role" }, { key: "description", label: "Description" }, { key: "compensation", label: "Pay" }]} />
                </div>
                <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-stone/40 pt-6">
                  <label className="flex min-h-11 items-center gap-3 text-sm text-cream"><input type="checkbox" checked={p.published} onChange={(e) => patch(p.id, { published: e.target.checked })} />Published</label>
                  <label className="flex min-h-11 items-center gap-3 text-sm text-cream"><input type="checkbox" checked={p.featured} onChange={(e) => change(items.map((x) => ({ ...x, featured: x.id === p.id ? e.target.checked : e.target.checked ? false : x.featured })))} />Featured on the homepage</label>
                  <button type="button" className={`${button} ml-auto text-red-300`} onClick={() => confirm(`Remove ${p.title}? It is gone once you save.`) && change(items.filter((x) => x.id !== p.id))}>Remove production</button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
      <SaveBar onSave={() => void save()} saving={saving} message={message} />
    </AdminShell>
  );
}
