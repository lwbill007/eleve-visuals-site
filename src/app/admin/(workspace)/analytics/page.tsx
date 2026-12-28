import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPanel } from "@/components/admin/os/AdminOSComponents";
import { WorkspaceChrome } from "@/components/admin/os/WorkspaceFrame";
import { requireAdmin } from "@/lib/auth";
import { getAnalyticsSummary } from "@/lib/analytics-server";
import { getBookingSteps } from "@/lib/analytics-funnel";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const PERIODS = [7, 30, 90];

/** A ruled list where the bar length shows each row's share of the largest one. */
function Bars({ rows, empty }: { rows: { label: string; value: number }[]; empty: string }) {
  if (!rows.some((row) => row.value > 0)) return <p className="text-fog">{empty}</p>;
  const max = Math.max(...rows.map((row) => row.value));
  return (
    <ul>
      {rows.map((row) => (
        <li key={row.label} className="relative flex items-center justify-between gap-4 border-b border-stone px-3 py-3">
          <span aria-hidden className="absolute inset-y-0 left-0 bg-accent/60" style={{ width: `${(row.value / max) * 100}%` }} />
          <span className="relative min-w-0 truncate">{row.label}</span>
          <span className="relative shrink-0 tabular-nums">{row.value.toLocaleString("en-US")}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function AdminVisitorsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  const asked = Number((await searchParams).days);
  const days = PERIODS.includes(asked) ? asked : 30;
  const [summary, bookingSteps] = await Promise.all([getAnalyticsSummary(days), getBookingSteps(days)]);
  const totals = [
    { label: "visits", value: summary.totals.uniqueSessions },
    { label: "pages viewed", value: summary.totals.pageviews },
    { label: "forms sent", value: summary.totals.conversions },
  ];

  return (
    <AdminShell title="Visitors">
      <WorkspaceChrome
        title="Visitors"
        extra={PERIODS.map((n) => (
          <Link
            key={n}
            href={`/admin/analytics?days=${n}`}
            aria-current={n === days ? "page" : undefined}
            className={cn("inline-flex min-h-11 items-center px-4", n === days ? "bg-cream text-ink" : "border border-stone hover:border-cream")}
          >
            {n} days
          </Link>
        ))}
      >
        <dl className="mb-10 grid border-y border-cream sm:grid-cols-3">
          {totals.map((t) => (
            <div key={t.label} className="flex flex-col-reverse justify-end py-5">
              <dt className="mt-1 text-sm text-fog">{t.label}</dt>
              <dd className="font-display text-6xl leading-none">{t.value.toLocaleString("en-US")}</dd>
            </div>
          ))}
        </dl>
        <div className="grid gap-x-12 gap-y-6 xl:grid-cols-2">
          <AdminPanel title="Most viewed pages">
            <Bars rows={summary.topPages.map((p) => ({ label: p.path === "/" ? "Homepage" : p.path, value: p.views }))} empty="No page views in this period." />
          </AdminPanel>
          <AdminPanel title="Where people come from">
            <Bars rows={summary.topSources.map((s) => ({ label: s.source, value: s.visits }))} empty="No visits in this period." />
          </AdminPanel>
          <AdminPanel title="Booking form" subtitle="How many people reach each step.">
            <Bars rows={bookingSteps} empty="Nobody has opened the booking form in this period." />
          </AdminPanel>
        </div>
      </WorkspaceChrome>
    </AdminShell>
  );
}
