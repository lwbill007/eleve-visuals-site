"use client";

import Link from "next/link";
import { useState } from "react";
import { CandidateActions, type ProfileChoice } from "@/components/admin/casting/CandidateActions";
import { WorkspaceButton, WorkspaceChrome, WorkspaceEmpty } from "@/components/admin/os/WorkspaceFrame";
import { BOARD_COLUMNS, CLOSED_STAGES, STAGE_LABELS, type Candidate, type CastingRole } from "@/lib/casting";
import { cn } from "@/lib/utils";

export function BoardClient({ production: p, candidates, profiles }: {
  production: { id: string; title: string; published: boolean; roles: CastingRole[] }; candidates: Candidate[]; profiles: ProfileChoice[];
}) {
  const [roleId, setRoleId] = useState("");
  const shown = candidates.filter((c) => !roleId || c.roleId === roleId);
  const closed = shown.filter((c) => CLOSED_STAGES.includes(c.stage));
  const open = shown.length - closed.length;
  const find = `/admin/casting/people?for=${encodeURIComponent(`${p.id}:${roleId || p.roles[0]?.id || ""}`)}`;

  const card = (c: Candidate, showStage = false) => (
    <li key={`${c.submissionId}-${c.roleId}`} className={cn("border-b border-stone py-4", !c.replySeen && "border-l-4 border-l-accent pl-3")}>
      <Link href={`/admin/casting/people/${c.submissionId}`} className="text-lg underline-offset-4 hover:underline">{c.name}</Link>
      {!roleId && <span className="block text-sm">{p.roles.find((r) => r.id === c.roleId)?.title ?? "Removed role"}</span>}
      <span className="block text-sm text-fog">{[c.isMuse ? "Muse" : c.mainRole, c.city].filter(Boolean).join(", ")}</span>
      {showStage && <span className="block text-sm">{STAGE_LABELS[c.stage]}</span>}
      <CandidateActions candidate={c} productionId={p.id} production={p.title} published={p.published} role={p.roles.find((r) => r.id === c.roleId)} profiles={profiles} />
    </li>
  );

  return (
    <WorkspaceChrome title={p.title} description={p.published ? undefined : "Hidden from the site. Only you, and people you invite, see it."}
      extra={<><WorkspaceButton href="/admin/originals">Edit roles</WorkspaceButton>{p.roles.length > 0 && <WorkspaceButton href={find} variant="primary">Find people</WorkspaceButton>}</>}>
      {p.roles.length === 0 ? (
        <WorkspaceEmpty title="No roles yet" detail="Add the roles this production needs, then come back to fill them." actionHref="/admin/originals" actionLabel="Add roles" />
      ) : (
        <>
          <div role="group" aria-label="Role" className="mb-10 flex flex-wrap gap-x-7 gap-y-1 border-b border-cream">
            {[{ id: "", title: "All roles" }, ...p.roles].map((r) => (
              <button key={r.id} type="button" aria-pressed={roleId === r.id} onClick={() => setRoleId(r.id)}
                className={cn("-mb-px min-h-12 border-b-4 text-left text-lg", roleId === r.id ? "border-cream" : "border-transparent text-fog hover:text-cream")}>
                {r.title} <span className="text-sm">{candidates.filter((c) => (!r.id || c.roleId === r.id) && !CLOSED_STAGES.includes(c.stage)).length}</span>
              </button>
            ))}
          </div>
          {open === 0 ? (
            <WorkspaceEmpty title="Nobody here yet" detail="Search the people who applied to ÉLEVÉ and shortlist the ones who fit." actionHref={find} actionLabel="Find people" />
          ) : (
            <div className="-mx-4 flex overflow-x-auto px-4 pb-6 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
              {BOARD_COLUMNS.map((col) => {
                const items = shown.filter((c) => col.stages.includes(c.stage));
                return (
                  <section key={col.id} aria-label={col.label} className="w-72 shrink-0 border-l border-stone px-4 first:border-l-0 first:pl-0">
                    <h2 className="flex items-baseline justify-between border-b border-cream pb-2 font-display text-2xl">{col.label} <span className="font-body text-sm text-fog">{items.length}</span></h2>
                    <ul className="min-h-24">{items.map((c) => card(c))}</ul>
                  </section>
                );
              })}
            </div>
          )}
          {closed.length > 0 && (
            <details className="mt-8 border-t border-stone">
              <summary className="min-h-12 cursor-pointer py-3 text-lg">Not moving forward or withdrawn ({closed.length})</summary>
              <ul className="grid gap-x-8 md:grid-cols-2 xl:grid-cols-3">{closed.map((c) => card(c, true))}</ul>
            </details>
          )}
        </>
      )}
    </WorkspaceChrome>
  );
}
