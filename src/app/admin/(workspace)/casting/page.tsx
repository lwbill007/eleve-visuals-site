import Link from "next/link";
import { WorkspaceButton, WorkspaceChrome, WorkspaceEmpty } from "@/components/admin/os/WorkspaceFrame";
import { AdminPanel } from "@/components/admin/os/AdminOSComponents";
import { requireAdmin } from "@/lib/auth";
import { getCastingOverview } from "@/lib/casting-server";

export const dynamic = "force-dynamic";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default async function CastingPage() {
  await requireAdmin();
  const { productions, waiting, replies, total } = await getCastingOverview();
  return (
    <WorkspaceChrome
      title="Casting"
      description="Fill the roles in your productions from people who already applied to ÉLEVÉ."
      extra={<WorkspaceButton href="/admin/casting/people" variant="primary">Find people</WorkspaceButton>}
    >
      {productions.length === 0 ? (
        <WorkspaceEmpty title="No productions yet" detail="Add a production and its roles first. It can stay hidden from the site while you cast it." actionHref="/admin/originals" actionLabel="Add a production" />
      ) : (
        <ul className="border-t border-cream">
          {productions.map((p) => (
            <li key={p.id} className="border-b border-stone">
              <Link href={`/admin/casting/${p.id}`} className="group grid gap-x-8 gap-y-1 py-6 md:grid-cols-[1.6fr_1fr_1fr] md:items-baseline">
                <span className="font-display text-4xl leading-none group-hover:underline group-hover:decoration-1 group-hover:underline-offset-8 lg:text-5xl">{p.title}</span>
                <span>{p.roles ? `${p.filled} of ${count(p.roles, "role", "roles")} filled` : "No roles added"}<span className="block text-sm text-fog">{p.status}{p.published ? "" : ", hidden from the site"}</span></span>
                <span className="md:text-right">{count(p.people, "person", "people")} considered{p.applied > 0 && <span className="block text-sm">{p.applied} new to review</span>}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-14 grid gap-x-14 xl:grid-cols-2">
        <AdminPanel title="Answers to invitations">
          {replies.length ? (
            <ul>
              {replies.map((r) => (
                <li key={r.id} className="border-b border-stone">
                  <Link href={`/admin/casting/people/${r.submissionId}`} className="group block py-4">
                    <span className="block text-lg group-hover:underline group-hover:underline-offset-4">{r.name} said {r.response}</span>
                    <span className="text-sm text-fog">{r.role}, {r.production}</span>
                    {r.note && <span className="mt-1 block text-sm">{r.note}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="text-fog">No new answers.</p>}
        </AdminPanel>
        <AdminPanel title="New applications">
          {waiting.length ? (
            <ul>
              {waiting.slice(0, 8).map((p) => (
                <li key={p.id} className="border-b border-stone">
                  <Link href={`/admin/casting/people/${p.id}`} className="group flex items-baseline justify-between gap-6 py-4">
                    <span><span className="block text-lg group-hover:underline group-hover:underline-offset-4">{p.name}</span><span className="text-sm text-fog">{[p.primaryRole, p.city].filter(Boolean).join(", ")}</span></span>
                    <span className="shrink-0 text-sm text-fog">{p.type === "talent" ? "Talent network" : p.type === "muse" ? "Muse" : "Casting call"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="text-fog">{total ? "Everyone has been looked at." : "Nobody has applied yet. People arrive from the talent, casting and Muse forms."}</p>}
          {waiting.length > 8 && <Link href="/admin/casting/people" className="mt-4 inline-block underline underline-offset-4">See all {waiting.length}</Link>}
        </AdminPanel>
      </div>
    </WorkspaceChrome>
  );
}
