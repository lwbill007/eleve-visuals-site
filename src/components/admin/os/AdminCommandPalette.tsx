"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ADMIN_PAGES } from "@/config/admin-nav";
import { AdminOverlay } from "@/components/admin/os/AdminOverlay";
import { adminFetch } from "@/lib/admin-fetch";
import { cn } from "@/lib/utils";

type Result = { label: string; sub: string; href: string };

/** Search box for people, projects and admin pages (⌘K). */
export function AdminCommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Result[]>([]);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const q = query.trim().toLowerCase();

  const results = useMemo<Result[]>(() => {
    const pages = ADMIN_PAGES.filter((p) => !q || `${p.label} ${p.section} ${p.also ?? ""}`.toLowerCase().includes(q));
    return [...found, ...pages.map((p) => ({ label: p.label, sub: p.section, href: p.href }))];
  }, [q, found]);

  useEffect(() => {
    if (open) return;
    setQuery("");
    setFound([]);
  }, [open]);

  useEffect(() => {
    setActive(0);
    if (q.length < 2) return setFound([]);
    let stale = false;
    const timer = setTimeout(async () => {
      const res = await adminFetch(`/api/admin/os/search?q=${encodeURIComponent(q)}`).catch(() => null);
      const body = res?.ok ? ((await res.json()) as { results?: Result[] }) : null;
      if (!stale) setFound(body?.results ?? []);
    }, 250);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [q]);

  const go = (href: string) => {
    router.push(href);
    onClose();
  };

  return (
    <AdminOverlay open={open} onClose={onClose} title="Search" description="Find a person, project or admin page." initialFocusRef={inputRef}>
      <input
        ref={inputRef}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => Math.max(0, Math.min(results.length - 1, i + (e.key === "ArrowDown" ? 1 : -1))));
          }
          if (e.key === "Enter" && results[active]) {
            e.preventDefault();
            go(results[active].href);
          }
        }}
        aria-label="Search"
        placeholder="Search a name, project or page"
        className="border-0! border-b! border-cream! bg-transparent! px-5! py-5! font-display text-2xl"
      />
      <ul className="max-h-[min(60vh,420px)] overflow-y-auto py-2">
        {results.length === 0 ? <li className="px-5 py-8 text-fog">Nothing found.</li> : null}
        {results.map((item, i) => (
          <li key={`${item.href}-${item.label}-${i}`}>
            <button
              type="button"
              onClick={() => go(item.href)}
              className={cn("flex w-full items-baseline justify-between gap-4 px-5 py-2.5 text-left", i === active ? "bg-accent" : "hover:bg-charcoal")}
            >
              <span className="min-w-0 truncate">{item.label}</span>
              <span className="shrink-0 text-sm text-fog">{item.sub}</span>
            </button>
          </li>
        ))}
      </ul>
    </AdminOverlay>
  );
}

export function useCommandPalette() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return { open, setOpen };
}
