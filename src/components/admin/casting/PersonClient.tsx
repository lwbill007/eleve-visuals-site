"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AdminTextarea } from "@/components/admin/AdminForm";
import { useAdminToast } from "@/components/admin/AdminToast";
import { CandidateActions, useCasting, type ProfileChoice } from "@/components/admin/casting/CandidateActions";
import { standing } from "@/components/admin/casting/PeopleClient";
import { AdminPanel } from "@/components/admin/os/AdminOSComponents";
import { WorkspaceButton, WorkspaceChrome } from "@/components/admin/os/WorkspaceFrame";
import { adminFetch } from "@/lib/admin-fetch";
import { emailComposerHref } from "@/lib/admin-operations";
import { PERSON_STATUSES, type Candidate, type CastingRole, type Person } from "@/lib/casting";
import { CREATIVE_LABELS, CREATIVE_STATUSES, isCreativeType } from "@/lib/creative-applications";

interface Place { candidate: Candidate; productionId: string; production: string; published: boolean; role: CastingRole | undefined }
interface Application { id: string; type: string; status: string; createdAt: string; answers: Record<string, unknown> }

/** Answers worth reading per application, in form order. Contact details and links show separately. */
const ANSWERS: [string, string][] = [
  ["production", "Applied to"], ["role", "Role"], ["path", "Muse path"], ["discipline", "What they do"], ["primaryRole", "Main role"], ["secondaryRoles", "Other roles"],
  ["experienceLevel", "Experience"], ["skills", "Skills"], ["travel", "Travel"], ["availability", "Usually free"], ["availabilityNote", "Available"],
  ["compensation", "Pay"], ["interests", "Interested in"], ["whyRole", "Why this role"], ["objective", "What they want to make"], ["about", "About"],
];

export function PersonClient({ person: p, notes: savedNotes, unreadIds, applications, places, profiles }: {
  person: Person; notes: string; unreadIds: string[]; applications: Application[]; places: Place[]; profiles: ProfileChoice[];
}) {
  const router = useRouter();
  const { toast } = useAdminToast();
  const [notes, setNotes] = useState(savedNotes);
  const [busy, setBusy] = useState(false);

  async function patch(body: Record<string, unknown>) {
    const res = await adminFetch("/api/admin/submissions", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error("save failed");
  }
  async function update(body: Record<string, unknown>, done: string) {
    setBusy(true);
    try {
      await patch({ id: p.id, ...body });
      toast(done);
      router.refresh();
    } catch {
      toast("Not saved. Try again.", "error");
    } finally {
      setBusy(false);
    }
  }

  const unread = unreadIds.join(",");
  useEffect(() => {
    for (const id of unread.split(",").filter(Boolean)) void patch({ id, read: true }).catch(() => undefined);
  }, [unread]);

  const statuses = p.type === "talent" ? PERSON_STATUSES : isCreativeType(p.type) && p.type === "muse" ? CREATIVE_STATUSES.muse : null;
  const contact = [
    ["Email", p.email, `mailto:${p.email}`], ["Phone", p.phone, `tel:${p.phone.replace(/[^\d+]/g, "")}`],
    ["Instagram", p.instagram && `@${p.instagram}`, `https://instagram.com/${encodeURIComponent(p.instagram)}`],
  ].filter(([, v]) => v);

  return (
    <WorkspaceChrome title={p.name} description={[p.primaryRole, p.city, standing(p)].filter(Boolean).join(". ")}
      extra={<><WorkspaceButton href="/admin/casting/people">All people</WorkspaceButton>{p.email && <WorkspaceButton variant="primary" href={emailComposerHref({ email: p.email, name: p.name, source: "crm" })}>Email</WorkspaceButton>}</>}>
      <div className="grid gap-x-14 xl:grid-cols-[1.4fr_1fr]">
        <div>
          <AdminPanel title="Roles">
            {places.length === 0 ? (
              <p className="text-fog">Not considered for anything yet.{" "}{p.inviteId ? <Link href="/admin/casting/people" className="text-cream underline underline-offset-4">Choose a role in People</Link> : null}</p>
            ) : (
              <ul>
                {places.map((x) => (
                  <li key={`${x.candidate.submissionId}-${x.candidate.roleId}`} className="border-b border-stone py-5">
                    <Link href={`/admin/casting/${x.productionId}`} className="font-display text-3xl underline-offset-4 hover:underline">{x.role?.title ?? "Removed role"}</Link>
                    <span className="block text-fog">{x.production}</span>
                    <CandidateActions candidate={x.candidate} productionId={x.productionId} production={x.production} published={x.published} role={x.role} profiles={profiles} />
                    {x.role && <RoleNotes place={x} />}
                  </li>
                ))}
              </ul>
            )}
          </AdminPanel>
          {applications.map((a) => (
            <AdminPanel key={a.id} title={isCreativeType(a.type) ? `${CREATIVE_LABELS[a.type].badge} application` : "Application"} subtitle={`Sent ${new Date(a.createdAt).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "America/Los_Angeles" })}`}>
              <dl>
                {ANSWERS.map(([key, label]) => {
                  const v = a.answers[key];
                  const value = Array.isArray(v) ? v.join(", ") : typeof v === "string" ? v : "";
                  return value ? <div key={key} className="grid gap-1 border-b border-stone py-3 sm:grid-cols-[10rem_1fr]"><dt className="text-sm text-fog">{label}</dt><dd className="break-words whitespace-pre-line">{value}</dd></div> : null;
                })}
              </dl>
            </AdminPanel>
          ))}
        </div>
        <div>
          {p.links.length > 0 && (
            <AdminPanel title="Work">
              <p className="flex flex-wrap gap-3">{p.links.map((l) => <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center bg-cream px-6 text-ink">{l.label}</a>)}</p>
            </AdminPanel>
          )}
          <AdminPanel title="Contact">
            <dl>{contact.map(([label, value, href]) => <div key={label} className="grid grid-cols-[6rem_1fr] gap-4 border-b border-stone py-3"><dt className="text-sm text-fog">{label}</dt><dd className="min-w-0 break-words"><a href={href} className="underline underline-offset-4">{value}</a></dd></div>)}</dl>
          </AdminPanel>
          {statuses ? (
            <AdminPanel title="Standing">
              <select aria-label={`Standing of ${p.name}`} value={p.status} disabled={busy} onChange={(e) => void update({ status: e.target.value }, "Standing changed.")}>
                {!statuses.some((s) => s.id === p.status) && <option value={p.status}>{CREATIVE_STATUSES.talent.find((s) => s.id === p.status)?.label ?? p.status}</option>}
                {statuses.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </AdminPanel>
          ) : <AdminPanel title="Standing"><p className="text-fog">They applied to one casting call. To consider them for more, ask them to join the talent network.</p></AdminPanel>}
          <AdminPanel title="Private notes">
            <AdminTextarea aria-label="Private notes" rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} />
            <div className="mt-3"><WorkspaceButton disabled={busy || notes === savedNotes} onClick={() => void update({ notes }, "Notes saved.")}>Save notes</WorkspaceButton></div>
          </AdminPanel>
        </div>
      </div>
    </WorkspaceChrome>
  );
}

function RoleNotes({ place: { candidate: c, productionId, role } }: { place: Place }) {
  const { act, busy } = useCasting();
  const [notes, setNotes] = useState(c.notes);
  return (
    <details className="mt-2" open={Boolean(c.notes)}>
      <summary className="min-h-10 cursor-pointer py-2 text-sm">Notes for this role</summary>
      <AdminTextarea aria-label={`Notes on ${c.name} for ${role?.title}`} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      <div className="mt-2"><WorkspaceButton disabled={busy || notes === c.notes} onClick={() => void act({ action: "notes", key: { submissionId: c.submissionId, productionId, roleId: c.roleId }, notes }, "Notes saved.")}>Save</WorkspaceButton></div>
    </details>
  );
}
