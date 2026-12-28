"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useCasting } from "@/components/admin/casting/CandidateActions";
import { WorkspaceButton, WorkspaceChrome, WorkspaceEmpty, WorkspaceToolbar } from "@/components/admin/os/WorkspaceFrame";
import { NO_FILTERS, PERSON_STATUSES, STAGE_LABELS, filterPeople, type Person, type PersonFilters } from "@/lib/casting";
import { AVAILABILITY_OPTIONS, COMPENSATION_OPTIONS, CREATIVE_STATUSES, EXPERIENCE_OPTIONS, TALENT_DEPARTMENTS, TRAVEL_OPTIONS, isCreativeType } from "@/lib/creative-applications";

const ROLES = Object.fromEntries(TALENT_DEPARTMENTS.map((d) => [d.department, d.roles]));
const STANDINGS: [PersonFilters["standing"], string][] = [
  ["", "Everyone active"], ["invitable", "Can be invited"], ["new", "Not looked at yet"], ["talent_pool", "In the talent pool"], ["muse", "Active Muses"], ["closed", "Declined or withdrawn"],
];

export function standing(p: Person) {
  const label = PERSON_STATUSES.find((s) => s.id === p.status)?.label ?? (isCreativeType(p.type) ? CREATIVE_STATUSES[p.type].find((s) => s.id === p.status)?.label : undefined) ?? p.status;
  return p.type === "muse" ? `Muse, ${label.toLowerCase()}` : p.type === "casting" ? "Casting call only" : label;
}

export function PeopleClient({ people, openings, initialFor }: { people: Person[]; openings: { productionId: string; roleId: string; label: string }[]; initialFor: string }) {
  const { act, busy } = useCasting();
  const [f, setF] = useState<PersonFilters>(NO_FILTERS);
  const [target, setTarget] = useState(openings.some((o) => `${o.productionId}:${o.roleId}` === initialFor) ? initialFor : "");
  const opening = openings.find((o) => `${o.productionId}:${o.roleId}` === target);
  const rows = useMemo(() => filterPeople(people, f, ROLES), [people, f]);
  const set = (part: Partial<PersonFilters>) => setF((v) => ({ ...v, ...part }));
  const select = (key: keyof PersonFilters, label: string, options: (string | [string, string])[]) => (
    <select aria-label={label} value={f[key]} onChange={(e) => set({ [key]: e.target.value } as Partial<PersonFilters>)} className="sm:w-auto!">
      {key !== "standing" && <option value="">{label}</option>}
      {options.map((o) => (typeof o === "string" ? <option key={o} value={o}>{o}</option> : <option key={o[0]} value={o[0]}>{o[1]}</option>))}
    </select>
  );
  const filtered = JSON.stringify(f) !== JSON.stringify(NO_FILTERS);

  return (
    <WorkspaceChrome title="People" description="Everyone from the talent network, casting calls and the Muse Program, one entry per person." extra={<WorkspaceButton href="/admin/casting">Productions</WorkspaceButton>}>
      {openings.length > 0 && (
        <div className="mb-8 bg-accent p-5">
          <label htmlFor="target" className="block text-lg">Shortlisting for</label>
          <select id="target" value={target} onChange={(e) => setTarget(e.target.value)} className="mt-2 max-w-xl">
            <option value="">Just browsing</option>
            {openings.map((o) => <option key={`${o.productionId}:${o.roleId}`} value={`${o.productionId}:${o.roleId}`}>{o.label}</option>)}
          </select>
          {opening && <Link href={`/admin/casting/${opening.productionId}`} className="mt-3 block w-fit underline underline-offset-4">Back to the board</Link>}
        </div>
      )}
      <WorkspaceToolbar search={f.q} onSearch={(q) => set({ q })} searchPlaceholder="Search name, city, skill">
        <div className="grid grid-cols-2 gap-3 sm:contents">
        <select aria-label="Department" value={f.department} onChange={(e) => set({ department: e.target.value, role: "" })} className="sm:w-auto!">
          <option value="">Any department</option>
          {TALENT_DEPARTMENTS.map((d) => <option key={d.department}>{d.department}</option>)}
        </select>
        {select("role", "Any role", f.department ? ROLES[f.department] : TALENT_DEPARTMENTS.flatMap((d) => d.roles))}
        {select("experience", "Any experience", EXPERIENCE_OPTIONS)}
        {select("availability", "Any time", AVAILABILITY_OPTIONS)}
        {select("travel", "Any travel", TRAVEL_OPTIONS)}
        {select("compensation", "Any pay preference", COMPENSATION_OPTIONS)}
        {select("standing", "Show", STANDINGS)}
        </div>
      </WorkspaceToolbar>
      <p className="mb-3 text-sm text-fog" role="status">
        {rows.length} {rows.length === 1 ? "person" : "people"}
        {filtered && <button type="button" className="ml-4 min-h-10 text-cream underline underline-offset-4" onClick={() => setF(NO_FILTERS)}>Clear filters</button>}
      </p>
      {rows.length === 0 ? (
        <WorkspaceEmpty title={people.length ? "Nobody matches" : "Nobody has applied yet"} detail={people.length ? "Try fewer filters." : "People appear here when they send the talent, casting or Muse form."} />
      ) : (
        <ul className="border-t border-cream">
          {rows.map((p) => {
            const here = opening && p.placements.find((x) => x.productionId === opening.productionId && x.roleId === opening.roleId);
            return (
              <li key={p.id} className="grid gap-x-8 gap-y-3 border-b border-stone py-5 md:grid-cols-[1.3fr_1.3fr_1fr_auto]">
                <div className="min-w-0">
                  <Link href={`/admin/casting/people/${p.id}`} className="font-display text-3xl leading-tight break-words underline-offset-4 hover:underline">{p.name}</Link>
                  <span className="block text-sm text-fog">{p.city}</span>
                </div>
                <div>{p.primaryRole || "No role given"}{p.secondaryRoles.length > 0 && <span className="block text-sm text-fog">Also {p.secondaryRoles.join(", ")}</span>}</div>
                <div className="text-sm">
                  {[p.experience, p.availability.join(", ")].filter(Boolean).join(". ")}
                  <span className="block text-fog">{standing(p)}{p.type !== "muse" && p.isMuse ? ", also a Muse" : ""}</span>
                </div>
                <div className="md:w-40 md:text-right">
                  {!opening ? (p.placements.length > 0 && <span className="text-sm text-fog">{p.placements.length} {p.placements.length === 1 ? "role" : "roles"} considered</span>)
                    : here ? <span className="text-sm">{STAGE_LABELS[here.stage] ?? here.stage}</span>
                    : p.inviteId ? <WorkspaceButton disabled={busy} onClick={() => void act({ action: "shortlist", key: { submissionId: p.inviteId!, productionId: opening.productionId, roleId: opening.roleId } }, `${p.name} shortlisted.`)}>Shortlist</WorkspaceButton>
                    : <span className="text-sm text-fog">Can&rsquo;t be invited</span>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </WorkspaceChrome>
  );
}
