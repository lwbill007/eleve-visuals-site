import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getAddOnById, getPackageById } from "@/lib/booking-packages";
import { prisma } from "@/lib/db";
import { VERIFIED_SETTLED_PAYMENT_WHERE } from "@/lib/payments";
import { BookingDetailClient } from "./BookingDetailClient";

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [row, paid] = await Promise.all([
    prisma.submission.findUnique({ where: { id } }),
    prisma.payment.aggregate({
      where: { submissionId: id, ...VERIFIED_SETTLED_PAYMENT_WHERE },
      _sum: { amountCents: true },
    }),
  ]);
  if (!row || row.type !== "booking") notFound();

  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(row.data) as Record<string, unknown>;
  } catch {
    data = {};
  }
  const packageId = typeof data.packageId === "string" ? data.packageId : "";
  const addOnIds = Array.isArray(data.addOnIds) ? data.addOnIds.filter((x) => typeof x === "string") : [];
  const paidCents = paid._sum.amountCents ?? 0;

  return (
    <BookingDetailClient
      submission={{
        id: row.id,
        status: row.status,
        notes: row.notes || "",
        read: row.read,
        createdAt: row.createdAt.toISOString(),
        contactEmail: row.contactEmail || "",
        data,
      }}
      packageName={getPackageById(packageId)?.name ?? packageId}
      addOns={addOnIds.map((addOn) => getAddOnById(addOn)?.name ?? addOn).join(", ")}
      paid={paidCents > 0 ? (paidCents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" }) : ""}
    />
  );
}
