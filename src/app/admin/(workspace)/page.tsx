import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { bookingDetailHref } from "@/lib/admin-operations";
import { INQUIRY_STATUS_LABELS, normalizeInquiryStatus } from "@/lib/booking-pipeline";
import { CREATIVE_LABELS, isCreativeType } from "@/lib/creative-applications";

export const dynamic = "force-dynamic";

const IN_PROGRESS = ["booked", "planning", "production", "editing"];
const DAY = 24 * 60 * 60 * 1000;

function read(raw: string): Record<string, unknown> {
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function text(...values: unknown[]) {
  return values.find((v): v is string => typeof v === "string" && Boolean(v.trim())) ?? "";
}

function kind(type: string) {
  if (type === "booking") return "Booking inquiry";
  if (type === "session") return "Sessions application";
  return isCreativeType(type) ? CREATIVE_LABELS[type].admin : "Message";
}

function href(type: string, id: string) {
  if (type === "booking") return bookingDetailHref(id);
  if (type === "session") return `/admin/applications?focus=${id}`;
  if (isCreativeType(type)) return `/admin/casting/people/${id}`;
  return `/admin/submissions?type=${type}&focus=${id}`;
}

export default async function AdminHomePage() {
  await requireAdmin();
  const now = Date.now();
  const select = { id: true, type: true, status: true, data: true, contactEmail: true, createdAt: true } as const;
  const [unread, unreadCount, bookings, visits, lastVisits] = await Promise.all([
    prisma.submission.findMany({ where: { read: false }, orderBy: { createdAt: "desc" }, take: 8, select }),
    prisma.submission.count({ where: { read: false } }),
    prisma.submission.findMany({ where: { type: "booking" }, orderBy: { updatedAt: "desc" }, select }),
    prisma.analyticsEvent.count({ where: { type: "pageview", createdAt: { gte: new Date(now - 7 * DAY) } } }),
    prisma.analyticsEvent.count({
      where: { type: "pageview", createdAt: { gte: new Date(now - 14 * DAY), lt: new Date(now - 7 * DAY) } },
    }),
  ]);
  const active = bookings.filter((b) => IN_PROGRESS.includes(normalizeInquiryStatus(b.status)));
  const open = bookings.filter((b) => ["lead", "qualified", "discovery", "proposal"].includes(normalizeInquiryStatus(b.status)));

  const facts = [
    { value: unreadCount, label: "to read", href: "/admin/submissions" },
    { value: open.length, label: open.length === 1 ? "open inquiry" : "open inquiries", href: "/admin/pipeline" },
    { value: active.length, label: active.length === 1 ? "active project" : "active projects", href: "/admin/submissions?type=booking" },
    { value: visits, label: `page views this week, ${lastVisits.toLocaleString("en-US")} the week before`, href: "/admin/analytics" },
  ];

  return (
    <AdminShell title="Home">
      <h1 className="font-display text-5xl leading-none tracking-tight lg:text-7xl">Today</h1>

      <dl className="mt-8 grid border-y border-cream sm:grid-cols-2 xl:grid-cols-4">
        {facts.map((fact) => (
          <Link
            key={fact.href}
            href={fact.href}
            className="flex flex-col-reverse justify-end border-b border-stone py-5 last:border-b-0 hover:bg-charcoal sm:px-5 sm:first:pl-0 xl:border-r xl:border-b-0 xl:last:border-r-0"
          >
            <dt className="mt-1 text-sm text-fog">{fact.label}</dt>
            <dd className="font-display text-6xl leading-none">{fact.value.toLocaleString("en-US")}</dd>
          </Link>
        ))}
      </dl>

      <div className="mt-12 grid gap-12 xl:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="font-display text-3xl">Waiting for you</h2>
          {unread.length ? (
            <ul className="mt-4 border-t border-cream">
              {unread.map((item) => {
                const data = read(item.data);
                return (
                  <li key={item.id} className="border-b border-stone">
                    <Link href={href(item.type, item.id)} className="group flex items-baseline justify-between gap-6 py-4">
                      <span className="min-w-0">
                        <span className="block truncate text-lg group-hover:underline group-hover:underline-offset-4">
                          {text(data.fullName, data.name, item.contactEmail, "No name given")}
                        </span>
                        <span className="text-sm text-fog">{kind(item.type)}</span>
                      </span>
                      <time dateTime={item.createdAt.toISOString()} className="shrink-0 text-sm text-fog">
                        {item.createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Los_Angeles" })}
                      </time>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-4 border-t border-cream py-6 text-fog">You&rsquo;re all caught up. New messages, bookings and applications show here.</p>
          )}
          {unreadCount > unread.length ? (
            <Link href="/admin/submissions" className="mt-4 inline-block underline underline-offset-4">See all {unreadCount}</Link>
          ) : null}
        </section>

        <section className="bg-accent p-6 lg:p-8">
          <h2 className="font-display text-3xl">Projects in progress</h2>
          {active.length ? (
            <ul className="mt-4 border-t border-cream">
              {active.slice(0, 8).map((item) => {
                const data = read(item.data);
                return (
                  <li key={item.id} className="border-b border-cream/25">
                    <Link href={bookingDetailHref(item.id)} className="group flex items-baseline justify-between gap-6 py-4">
                      <span className="min-w-0">
                        <span className="block truncate text-lg group-hover:underline group-hover:underline-offset-4">
                          {text(data.fullName, item.contactEmail, "No name given")}
                        </span>
                        <span className="text-sm">{text(data.preferredDate) ? `Asked for ${text(data.preferredDate)}` : "No date yet"}</span>
                      </span>
                      <span className="shrink-0 text-sm">{INQUIRY_STATUS_LABELS[normalizeInquiryStatus(item.status)]}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-4 border-t border-cream py-6">No booked projects right now. Move an inquiry to Booked and it shows here.</p>
          )}
        </section>
      </div>

      <nav aria-label="Shortcuts" className="mt-12 flex flex-wrap gap-3">
        {[
          ["Add a portfolio project", "/admin/portfolio"],
          ["Make a client gallery", "/admin/galleries"],
          ["Edit a page", "/admin/pages"],
        ].map(([label, to]) => (
          <Link key={to} href={to} className="inline-flex min-h-12 items-center bg-cream px-6 text-ink hover:bg-cream-dim">
            {label}
          </Link>
        ))}
      </nav>
    </AdminShell>
  );
}
