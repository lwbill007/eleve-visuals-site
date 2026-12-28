import { notFound } from "next/navigation";
import { PersonClient } from "@/components/admin/casting/PersonClient";
import { requireAdmin } from "@/lib/auth";
import { getBoard, getPerson, getProfileChoices } from "@/lib/casting-server";

export const dynamic = "force-dynamic";

export default async function CastingPersonPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const [found, profiles] = await Promise.all([getPerson((await params).id), getProfileChoices()]);
  if (!found) notFound();
  const ids = new Set(found.applications.map((a) => a.id));
  const boards = await Promise.all([...new Set(found.person.placements.map((p) => p.productionId))].map(getBoard));
  const places = boards.flatMap((b) => (b ? b.candidates.filter((c) => ids.has(c.submissionId)).map((candidate) => ({
    candidate, productionId: b.production.id, production: b.production.title, published: b.production.published, role: b.production.casting.roles.find((r) => r.id === candidate.roleId),
  })) : []));
  return <PersonClient {...found} places={places} profiles={profiles} />;
}
