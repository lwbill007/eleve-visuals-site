"use client";

import { Suspense, createContext, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { ADMIN_HOME, ADMIN_NAV, ADMIN_PAGE_EDITORS, findAdminPage, type AdminPage } from "@/config/admin-nav";
import { AdminCommandPalette, useCommandPalette } from "@/components/admin/os/AdminCommandPalette";

const AdminShellMountedContext = createContext(false);

/** Pages wrap themselves in this too; only the outermost one draws the frame. */
export function AdminShell({ children }: { children: React.ReactNode; title?: string }) {
  const shellMounted = useContext(AdminShellMountedContext);
  if (shellMounted) return <>{children}</>;
  return (
    <AdminShellMountedContext.Provider value>
      <Suspense fallback={<div className="theme-light min-h-screen bg-ink" aria-busy="true" />}>
        <AdminShellInner>{children}</AdminShellInner>
      </Suspense>
    </AdminShellMountedContext.Provider>
  );
}

function AdminShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const router = useRouter();
  const [navOpen, setNavOpen] = useState(false);
  const [desktopNav, setDesktopNav] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { open: paletteOpen, setOpen: setPaletteOpen } = useCommandPalette();
  const page = findAdminPage(pathname, search);
  const activeHref = ADMIN_PAGE_EDITORS.some((editor) => editor.href === page?.href) ? "/admin/pages" : page?.href;

  useEffect(() => setNavOpen(false), [pathname, search]);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const update = () => {
      setDesktopNav(query.matches);
      if (query.matches) setNavOpen(false);
    };
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (navOpen) {
      const menuButton = menuButtonRef.current;
      document.body.style.overflow = "hidden";
      const focusable = Array.from(
        navRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        ) ?? []
      );
      focusable[0]?.focus();

      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          setNavOpen(false);
          return;
        }
        if (event.key !== "Tab" || focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      };
      document.addEventListener("keydown", onKeyDown);
      return () => {
        document.body.style.overflow = "";
        document.removeEventListener("keydown", onKeyDown);
        menuButton?.focus();
      };
    }
  }, [navOpen]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  const link = (item: AdminPage) => (
    <Link
      key={item.href}
      href={item.href}
      aria-current={item.href === activeHref ? "page" : undefined}
      className={cn(
        "flex min-h-10 items-center px-3 text-[0.95rem] transition-colors",
        item.href === activeHref ? "bg-accent text-ink" : "text-cream-dim hover:bg-stone hover:text-cream"
      )}
    >
      {item.label}
    </Link>
  );

  return (
    <div data-admin-shell-root className="min-h-screen bg-ink lg:flex">
      <AdminCommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />

      {navOpen && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setNavOpen(false)}
          className="fixed inset-0 z-40 bg-ink/70 lg:hidden"
        />
      )}

      <aside
        id="admin-sidebar"
        ref={navRef}
        inert={!navOpen && !desktopNav}
        aria-hidden={!navOpen && !desktopNav}
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-ink transition-transform duration-300 lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:w-60 lg:shrink-0 lg:translate-x-0",
          navOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <Link href="/admin" className="px-6 pt-7 pb-5 font-display text-3xl text-cream">
          ÉLEVÉ
        </Link>
        <nav aria-label="Admin" className="flex-1 space-y-6 overflow-y-auto px-3 pb-6">
          {link(ADMIN_HOME)}
          {ADMIN_NAV.map((section) => (
            <div key={section.label}>
              <p className="px-3 pb-1.5 font-display text-lg text-accent">{section.label}</p>
              {section.items.map(link)}
            </div>
          ))}
        </nav>
        <div className="flex items-center justify-between border-t border-stone px-6 py-4 text-sm text-fog">
          <Link href="/" className="hover:text-cream">View site</Link>
          <button type="button" onClick={logout} className="hover:text-cream">Sign out</button>
        </div>
      </aside>

      <div className="theme-light flex min-w-0 flex-1 flex-col bg-ink text-cream">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-stone bg-ink px-4 py-3 lg:hidden">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setNavOpen(true)}
            aria-label="Open menu"
            aria-controls="admin-sidebar"
            aria-expanded={navOpen}
            className="flex min-h-11 items-center gap-3"
          >
            <span aria-hidden className="grid gap-1.5">
              <span className="h-px w-6 bg-cream" />
              <span className="h-px w-6 bg-cream" />
            </span>
            <span className="font-display text-xl">{page?.label ?? "ÉLEVÉ"}</span>
          </button>
          <button type="button" onClick={() => setPaletteOpen(true)} className="min-h-11 text-sm underline underline-offset-4">
            Search
          </button>
        </header>

        <div className="hidden justify-end px-10 pt-6 lg:flex">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex w-72 items-center justify-between border-b border-cream pb-2 text-sm text-fog hover:text-cream"
            aria-keyshortcuts="Meta+K Control+K"
          >
            <span>Search clients, projects, pages</span>
            <kbd className="font-body text-xs">⌘K</kbd>
          </button>
        </div>

        <main className="w-full min-w-0 flex-1 px-4 pt-8 pb-24 sm:px-6 lg:px-10 lg:pt-4">{children}</main>
      </div>
    </div>
  );
}
