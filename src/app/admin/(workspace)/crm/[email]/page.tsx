import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPanel } from "@/components/admin/os/AdminOSComponents";
import { WorkspaceButton, WorkspaceChrome } from "@/components/admin/os/WorkspaceFrame";
import { bookingDetailHref, emailComposerHref } from "@/lib/admin-operations";
import { getAdminCRMContacts } from "@/lib/admin-os-server";
import { requireAdmin } from "@/lib/auth";
import { INQUIRY_STATUS_LABELS, normalizeInquiryStatus } from "@/lib/booking-pipeline";
import { CREATIVE_LABELS, CREATIVE_STATUSES, isCreativeType } from "@/lib/creative-applications";
import { prisma } from "@/lib/db";
import { APPLICATION_STATUS_LABELS, normalizeApplicationStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

function describe(row: { id: string; type: string; status: string }) {
  if (row.type === "booking")
    return { kind: "Booking inquiry", stage: INQUIRY_STATUS_LABELS[normalizeInquiryStatus(row.status)], href: bookingDetailHref(row.id) };
  if (row.type === "session")
    return {
      kind: "Sessions application",
      stage: APPLICATION_STATUS_LABELS[normalizeApplicationStatus(row.status)],
      href: `/admin/applications?focus=${row.id}`,
    };
  const href = `/admin/submissions?type=${row.type}&focus=${row.id}`;
  if (isCreativeType(row.type))
    return {
      kind: CREATIVE_LABELS[row.type].admin,
      stage: CREATIVE_STATUSES[row.type].find((s) => s.id === row.status)?.label ?? row.status,
      href,
    };
  return { kind: "Message", stage: INQUIRY_STATUS_LABELS[normalizeInquiryStatus(row.status)], href };
}

export default async function AdminClientPage({ params }: { params: Promise<{ email: string }> }) {
  await requireAdmin();
  const email = decodeURIComponent((await params).email).toLowerCase().trim();
  const client = (await getAdminCRMContacts()).find((c) => c.email === email);
  if (!client) notFound();

  const [rows, payments] = await Promise.all([
    prisma.submission.findMany({
      where: { OR: [{ contactEmail: { equals: email, mode: "insensitive" } }, { data: { contains: email, mode: "insensitive" } }] },
      orderBy: { createdAt: "desc" },
      select: { id: true, type: true, status: true, notes: true, createdAt: true },
    }),
    prisma.payment.findMany({
      where: { customerEmail: { equals: email, mode: "insensitive" } },
      orderBy: { paidAt: "desc" },
      select: { id: true, amountCents: true, status: true, description: true, paidAt: true },
    }),
  ]);
  const day = (d: Date) => d.toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "America/Los_Angeles" });
  const instagram = client.instagram.replace(/^@/, "");
  const facts = [
    ["Email", client.email, `mailto:${client.email}`],
    ["Phone", client.phone, `tel:${client.phone.replace(/[^\d+]/g, "")}`],
    ["Instagram", instagram && `@${instagram}`, `https://instagram.com/${encodeURIComponent(instagram)}`],
  ].filter(([, value]) => value);

  return (
    <AdminShell title="Client">
      <WorkspaceChrome
        title={client.name || client.email}
        extra={
          <WorkspaceButton variant="primary" href={emailComposerHref({ email: client.email, name: client.name, source: "crm" })}>
            Email
          </WorkspaceButton>
        }
      >
        <div className="grid gap-x-14 xl:grid-cols-[1.4fr_1fr]">
          <AdminPanel title="What they’ve sent">
            <ul>
              {rows.map((row) => {
                const item = describe(row);
                return (
                  <li key={row.id} className="border-b border-stone">
                    <Link href={item.href} className="group flex items-baseline justify-between gap-6 py-4">
                      <span className="min-w-0">
                        <span className="block text-lg group-hover:underline group-hover:underline-offset-4">{item.kind}</span>
                        <span className="text-sm text-fog">{item.stage}</span>
                        {row.notes ? <span className="mt-1 block max-w-prose text-sm whitespace-pre-line">{row.notes}</span> : null}
                      </span>
                      <time dateTime={row.createdAt.toISOString()} className="shrink-0 text-sm text-fog">{day(row.createdAt)}</time>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </AdminPanel>
          <div>
            <AdminPanel title="Contact">
              <dl>
                {facts.map(([label, value, href]) => (
                  <div key={label} className="grid grid-cols-[6rem_1fr] gap-4 border-b border-stone py-3">
                    <dt className="text-sm text-fog">{label}</dt>
                    <dd className="min-w-0 break-words">
                      <a href={href} className="underline underline-offset-4">{value}</a>
                    </dd>
                  </div>
                ))}
              </dl>
            </AdminPanel>
            <AdminPanel title="Payments">
              {payments.length ? (
                <ul>
                  {payments.map((p) => (
                    <li key={p.id} className="flex justify-between gap-4 border-b border-stone py-3">
                      <span className="min-w-0">
                        {p.description || "Payment"}
                        <span className="block text-sm text-fog">{day(p.paidAt)}, {p.status}</span>
                      </span>
                      <span className="shrink-0">${(p.amountCents / 100).toLocaleString("en-US")}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-fog">No payments from this email yet.</p>
              )}
            </AdminPanel>
          </div>
        </div>
      </WorkspaceChrome>
    </AdminShell>
  );
}
