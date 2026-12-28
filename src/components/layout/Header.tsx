"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { SiteConfig, NavLink } from "@/lib/types";
import { NAVIGATION } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { trackEngagement } from "@/lib/analytics-client";

interface HeaderProps {
  siteConfig: SiteConfig;
  navLinks?: NavLink[];
}

function isCurrent(item: NavLink, pathname: string): boolean {
  if (item.href === "/") return pathname === "/";
  return (
    pathname === item.href ||
    pathname.startsWith(`${item.href}/`) ||
    (item.children ?? []).some((child) => child.href !== "/" && isCurrent(child, pathname))
  );
}

/** The label is always a link. The arrow next to it opens the submenu for keyboard and touch; a mouse can just hover. */
function DesktopNavItem({ item, pathname }: { item: NavLink; pathname: string }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const label = item.href === "/portfolio" ? "Work" : item.label;
  const children = item.children ?? [];

  useEffect(() => setOpen(false), [pathname]);

  const link = (
    <Link
      href={item.href}
      aria-current={pathname === item.href ? "page" : undefined}
      className={cn(
        "label-caps inline-flex min-h-11 items-center text-[0.6rem]",
        isCurrent(item, pathname) ? "text-cream" : "text-fog hover:text-cream"
      )}
    >
      <span className="link-underline">{label}</span>
    </Link>
  );
  if (children.length === 0) return link;

  return (
    <div
      ref={wrapRef}
      className="relative flex items-center"
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
      onBlur={(e) => {
        if (!wrapRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          buttonRef.current?.focus();
        }
      }}
    >
      {link}
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${label} menu`}
        // Hovering has already opened it for a mouse, so a mouse click must not close it again.
        onClick={(e) => {
          const mouse = (e.nativeEvent as PointerEvent).pointerType === "mouse";
          setOpen((value) => mouse || !value);
        }}
        className="flex h-11 w-6 items-center justify-center text-fog hover:text-cream"
      >
        <svg viewBox="0 0 10 6" className={cn("h-1.5 w-2.5 transition-transform", open && "rotate-180")} aria-hidden>
          <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </button>
      <ul
        id={menuId}
        hidden={!open}
        className="absolute top-full -left-5 min-w-52 border border-stone/60 bg-ink py-2"
      >
        {children.map((child) => (
          <li key={`${child.href}-${child.label}`}>
            <Link
              href={child.href}
              onClick={() => setOpen(false)}
              aria-current={pathname === child.href ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center px-5 text-sm hover:text-accent",
                pathname === child.href ? "text-cream" : "text-fog"
              )}
            >
              {child.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Header({ navLinks = [...NAVIGATION] }: HeaderProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen || !menuRef.current) return;
    const menu = menuRef.current;
    const focusable = Array.from(
      menu.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")
    );
    focusable[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        requestAnimationFrame(() => menuButtonRef.current?.focus());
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
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <>
      <header
        className={cn(
          "fixed top-0 right-0 left-0 z-50 border-b bg-ink/90 backdrop-blur-md transition-colors duration-500",
          scrolled || menuOpen
            ? "border-stone/40"
            : "border-transparent"
        )}
        style={{ transitionTimingFunction: "var(--ease-out-expo)" }}
      >
        <div className="flex w-full items-center justify-between px-5 py-5 md:px-8 lg:px-12">
          <Link
            href="/"
            className="font-display text-xl tracking-[0.16em] text-cream md:text-2xl"
            aria-label="ÉLEVÉVISUALS home"
          >
            ÉLEVÉ
            <span className="ml-2 text-[0.58rem] font-body tracking-[0.32em] text-fog uppercase">
              Visuals
            </span>
          </Link>

          <nav className="hidden items-center gap-6 xl:flex" aria-label="Main">
            {navLinks.map((item) => (
              <DesktopNavItem key={`${item.href}-${item.label}`} item={item} pathname={pathname} />
            ))}
            <Button
              variant="outline"
              size="sm"
              href="/book"
              onClick={() =>
                trackEngagement({ event: "cta_click", path: pathname, label: "nav_book" })
              }
            >
              Start a Project
            </Button>
          </nav>

          <button
            ref={menuButtonRef}
            type="button"
            className="relative z-50 -mr-2 flex h-11 w-11 flex-col items-center justify-center gap-1.5 xl:hidden"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
          >
            <span
              className={cn(
                "block h-px w-6 bg-cream transition-all duration-300",
                menuOpen && "translate-y-[3.5px] rotate-45"
              )}
            />
            <span
              className={cn(
                "block h-px w-6 bg-cream transition-all duration-300",
                menuOpen && "-translate-y-[3.5px] -rotate-45"
              )}
            />
          </button>
        </div>
      </header>

      {menuOpen && (
        <div
          ref={menuRef}
          id="mobile-nav"
          className="fixed inset-0 z-40 overflow-y-auto bg-ink px-6 pt-24 pb-12 xl:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
        >
          <nav className="mx-auto flex max-w-md flex-col" aria-label="Mobile">
          {navLinks.map((item) => {
            const children = (item.children ?? []).filter((child) => child.href !== item.href);
            return (
              <div key={`${item.href}-${item.label}`} className="border-b border-stone/40 py-3">
                <Link
                  href={item.href}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center font-display text-3xl",
                    isCurrent(item, pathname) ? "text-cream" : "text-fog"
                  )}
                >
                  {item.href === "/portfolio" ? "Work" : item.label}
                </Link>
                {children.length > 0 && (
                  <ul className="flex flex-wrap gap-x-6">
                    {children.map((child) => (
                      <li key={child.href}>
                        <Link
                          href={child.href}
                          aria-current={pathname === child.href ? "page" : undefined}
                          className="flex min-h-11 items-center text-sm text-fog hover:text-cream"
                        >
                          {child.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
          <div className="pt-8">
          <Button
            variant="primary"
            size="lg"
            href="/book"
            onClick={() =>
              trackEngagement({ event: "cta_click", path: pathname, label: "mobile_nav_book" })
            }
          >
            Start a Project
          </Button>
          </div>
          </nav>
        </div>
      )}
    </>
  );
}
