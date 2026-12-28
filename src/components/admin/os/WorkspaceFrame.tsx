"use client";

import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/os/AdminOSComponents";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { cn } from "@/lib/utils";

/** Shared control chrome — one look for refresh / secondary / primary. */
export function WorkspaceButton({
  children,
  onClick,
  href,
  variant = "secondary",
  disabled,
  type = "button",
  className,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  href?: string;
  variant?: "primary" | "secondary" | "ghost";
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
}) {
  const styles = cn(
    "inline-flex min-h-11 shrink-0 items-center justify-center px-5 py-2 text-sm transition-colors disabled:opacity-40",
    variant === "primary" &&
      "bg-cream text-ink hover:bg-cream-dim",
    variant === "secondary" &&
      "border border-cream text-cream hover:bg-charcoal",
    variant === "ghost" && "border border-transparent text-muted hover:text-cream",
    className
  );
  if (href) {
    return (
      <Link href={href} className={styles}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={styles}>
      {children}
    </button>
  );
}

export function WorkspaceError({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="border-y border-red-400 py-8"
    >
      <p className="font-display text-lg text-cream">Something went wrong</p>
      <p className="mt-2 text-sm text-red-300/90">{message}</p>
      {onRetry && (
        <div className="mt-5">
          <WorkspaceButton variant="primary" onClick={onRetry}>
            Retry
          </WorkspaceButton>
        </div>
      )}
    </div>
  );
}

export function WorkspaceEmpty({
  title,
  detail,
  actionHref,
  actionLabel,
}: {
  title: string;
  detail: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="border-y border-stone py-12">
      <p className="font-display text-3xl">{title}</p>
      <p className="mt-2 max-w-md text-sm text-muted">{detail}</p>
      {actionHref && actionLabel && (
        <div className="mt-5">
          <WorkspaceButton href={actionHref} variant="primary">
            {actionLabel}
          </WorkspaceButton>
        </div>
      )}
    </div>
  );
}

export function WorkspaceLoading({ rows = 4 }: { rows?: number }) {
  return <AdminPageSkeleton rows={rows} />;
}

export function WorkspaceHeader({
  title,
  description,
  onRefresh,
  refreshing,
  extra,
}: {
  title: string;
  description?: string;
  onRefresh?: () => void;
  refreshing?: boolean;
  extra?: React.ReactNode;
}) {
  return (
    <AdminPageHeader
      title={title}
      description={description}
      action={
        extra || onRefresh ? (
          <div className="flex flex-wrap items-center gap-2">
            {extra}
            {onRefresh && (
              <WorkspaceButton onClick={onRefresh} disabled={refreshing}>
                {refreshing ? "Refreshing…" : "Refresh"}
              </WorkspaceButton>
            )}
          </div>
        ) : undefined
      }
    />
  );
}

/** Consistent search + filter row. */
export function WorkspaceToolbar({
  search,
  onSearch,
  searchPlaceholder = "Search…",
  children,
}: {
  search?: string;
  onSearch?: (value: string) => void;
  searchPlaceholder?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      {onSearch && (
        <input
          type="search"
          value={search ?? ""}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          className="min-w-[12rem] flex-1 border border-stone/40 bg-charcoal/40 px-3 py-2.5 text-sm text-cream outline-none focus:border-accent/50"
        />
      )}
      {children}
    </div>
  );
}

/** Page title, optional actions, then the page. */
export function WorkspaceChrome({
  children,
  ...header
}: React.ComponentProps<typeof WorkspaceHeader> & { children: React.ReactNode }) {
  return (
    <div>
      <WorkspaceHeader {...header} />
      {children}
    </div>
  );
}
