import { PeopleClient } from "@/components/admin/casting/PeopleClient";
import { requireAdmin } from "@/lib/auth";
import { getPeople } from "@/lib/casting-server";
import { getProductions } from "@/lib/content";

export const dynamic = "force-dynamic";

export default async function CastingPeoplePage({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  await requireAdmin();
  const [people, productions, query] = await Promise.all([getPeople(), getProductions(), searchParams]);
  const openings = productions.flatMap((p) => p.casting.roles.map((r) => ({ productionId: p.id, roleId: r.id, label: `${r.title}, ${p.title}` })));
  return <PeopleClient people={people} openings={openings} initialFor={typeof query.for === "string" ? query.for : ""} />;
}
