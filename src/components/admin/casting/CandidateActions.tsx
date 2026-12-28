"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { AdminField, AdminInput, AdminTextarea } from "@/components/admin/AdminForm";
import { AdminOverlay } from "@/components/admin/os/AdminOverlay";
import { WorkspaceButton } from "@/components/admin/os/WorkspaceFrame";
import { useAdminToast } from "@/components/admin/AdminToast";
import { adminFetch } from "@/lib/admin-fetch";
import { CLOSED_STAGES, STAGE_LABELS, inTwoWeeks, movableStages, pacificToday, type Candidate, type CastingRole } from "@/lib/casting";
import { formatDay } from "@/lib/productions";

export interface CandidateKey { submissionId: string; productionId: string; roleId: string }
export interface ProfileChoice { slug: string; name: string }

/** Sends one casting action, says what happened, and reloads the page data. */
export function useCasting() {
  const router = useRouter();
  const { toast } = useAdminToast();
  const [busy, setBusy] = useState(false);
  const act = useCallback(
    async (body: { action: string; key: CandidateKey } & Record<string, unknown>, done?: string, refresh = true) => {
      setBusy(true);
      try {
        const res = await adminFetch("/api/admin/casting", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
        if (!res.ok) throw new Error(typeof data.error === "string" ? data.error : "That did not work. Try again.");
        if (done) toast(done);
        if (refresh) router.refresh();
        return data;
      } catch (error) {
        toast(error instanceof Error ? error.message : "That did not work. Try again.", "error");
        return null;
      } finally {
        setBusy(false);
      }
    },
    [router, toast]
  );
  return { act, busy, refresh: router.refresh };
}

const text = "min-h-10 text-sm underline underline-offset-4 disabled:opacity-40";

export function CandidateActions({ candidate: c, productionId, production, published, role, profiles }: {
  candidate: Candidate; productionId: string; production: string; published: boolean; role: CastingRole | undefined; profiles: ProfileChoice[];
}) {
  const { act, busy, refresh } = useCasting();
  const [open, setOpen] = useState<"" | "invite" | "credit">("");
  const key = { submissionId: c.submissionId, productionId, roleId: c.roleId };
  if (!role) return <p className="mt-2 text-sm text-fog">This role was removed from the production.</p>;

  const closed = CLOSED_STAGES.includes(c.stage);
  const invitable = ["new", "under_review", "shortlisted", "invited", "audition"].includes(c.stage);
  const waiting = c.invited && !c.response && !closed;
  const stages = movableStages(c.type);

  async function copyLink() {
    const data = await act({ action: "link", key });
    if (typeof data?.url === "string") await navigator.clipboard.writeText(data.url).catch(() => window.prompt("Copy this private link", String(data.url)));
  }

  return (
    <div>
      {c.response ? (
        <p className="mt-2 text-sm">
          <strong className="font-medium">{c.response === "yes" ? "Said yes" : "Said no"}</strong>{c.responseNote ? `: ${c.responseNote}` : ""}
          {!c.replySeen && <button type="button" disabled={busy} className={`${text} ml-3`} onClick={() => void act({ action: "seen", key })}>Mark read</button>}
        </p>
      ) : waiting ? (
        <p className="mt-2 text-sm text-fog">{c.emailed ? "Emailed." : "Link made, not emailed."} Answer by {formatDay(c.replyBy)}{pacificToday() > c.replyBy ? ", now passed" : ""}.</p>
      ) : null}
      <select
        value={c.stage} disabled={busy} aria-label={`Stage for ${c.name}, ${role.title}`} className="mt-3 px-2! py-1.5! text-sm"
        onChange={(e) => void act({ action: "move", key, stage: e.target.value }, "Stage changed.")}
      >
        {!stages.some((s) => s.id === c.stage) && <option value={c.stage}>{STAGE_LABELS[c.stage] ?? c.stage}</option>}
        {stages.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
      </select>
      <div className="mt-1 flex flex-wrap gap-x-4">
        {invitable && <button type="button" disabled={busy} className={text} onClick={() => setOpen("invite")}>{waiting ? "Send again" : c.response ? "Invite again" : "Invite"}</button>}
        {waiting && <button type="button" disabled={busy} className={text} onClick={() => void copyLink()}>Copy link</button>}
        {waiting && c.stage === "invited" && <button type="button" disabled={busy} className={text} onClick={() => confirm(`Cancel the invitation to ${c.name}? Their link will stop working.`) && void act({ action: "cancel", key }, "Invitation cancelled.")}>Cancel</button>}
        {c.stage === "completed" && <button type="button" disabled={busy} className={text} onClick={() => setOpen("credit")}>Publish credit</button>}
        {c.stage === "shortlisted" && c.type !== "casting" && !c.invited && !c.response && <button type="button" disabled={busy} className={text} onClick={() => void act({ action: "remove", key }, "Taken off the list.")}>Take off list</button>}
      </div>
      {open === "invite" && <InviteDialog candidate={c} role={role} production={production} published={published} busy={busy}
        // Reloading moves the card to another column, which would close this window before the link is copied.
        onClose={() => { setOpen(""); refresh(); }} send={(input) => act({ action: "invite", key, ...input }, undefined, false)} />}
      {open === "credit" && <CreditDialog candidate={c} role={role} production={production} published={published} profiles={profiles} busy={busy} onClose={() => setOpen("")}
        publish={(input) => act({ action: "credit", key, ...input }, published ? "Credit published." : "Credit saved. It shows when the production is published.")} />}
    </div>
  );
}

function InviteDialog({ candidate: c, role, production, published, busy, onClose, send }: {
  candidate: Candidate; role: CastingRole; production: string; published: boolean; busy: boolean; onClose: () => void;
  send: (input: { message: string; replyBy: string; email: boolean }) => Promise<Record<string, unknown> | null>;
}) {
  const [message, setMessage] = useState("");
  const [replyBy, setReplyBy] = useState(inTwoWeeks());
  const [result, setResult] = useState<{ url: string; email: boolean; emailed: boolean } | null>(null);
  const [copied, setCopied] = useState(false);
  async function go(email: boolean) {
    const data = await send({ message, replyBy, email });
    if (typeof data?.url === "string") setResult({ url: data.url, email, emailed: data.emailed === true });
  }
  return (
    <AdminOverlay open onClose={onClose} title={`Invite ${c.name}`} className="max-h-[80vh] overflow-y-auto">
      <div className="space-y-5 p-6 md:p-8">
        <h2 className="font-display text-4xl leading-none">Invite {c.name}</h2>
        {result ? (
          <>
            <p role="status">{result.emailed ? `Emailed to ${c.email}.` : result.email ? "The email did not go out. The link below works, so you can send it yourself." : "The private link is ready. Send it to them yourself."}</p>
            <AdminInput readOnly aria-label="Private link" value={result.url} onFocus={(e) => e.target.select()} />
            <div className="flex flex-wrap gap-3">
              <WorkspaceButton variant="primary" onClick={() => void navigator.clipboard.writeText(result.url).then(() => setCopied(true), () => setCopied(false))}>{copied ? "Copied" : "Copy link"}</WorkspaceButton>
              <WorkspaceButton onClick={onClose}>Done</WorkspaceButton>
            </div>
          </>
        ) : (
          <>
            <p>{role.title} in {production}. They get a private page with the role{role.compensation ? `, the pay (${role.compensation})` : ""} and your message, and answer yes or no.</p>
            {!role.compensation && <p className="text-sm text-fog">No pay is listed for this role, so the invitation won&rsquo;t mention it. You can add it in Productions.</p>}
            {!published && <p className="text-sm text-fog">{production} is hidden on the site. They will see its name and this role.</p>}
            <AdminField label="Your message (optional)"><AdminTextarea rows={4} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} /></AdminField>
            <AdminField label="Answer by"><AdminInput type="date" min={pacificToday()} value={replyBy} onChange={(e) => setReplyBy(e.target.value)} /></AdminField>
            <div className="flex flex-wrap gap-3">
              <WorkspaceButton variant="primary" disabled={busy || !c.email} onClick={() => void go(true)}>Email invitation</WorkspaceButton>
              <WorkspaceButton disabled={busy} onClick={() => void go(false)}>Just make the link</WorkspaceButton>
              <WorkspaceButton variant="ghost" onClick={onClose}>Close</WorkspaceButton>
            </div>
            {c.email && <p className="text-sm text-fog">Emails go to {c.email}.</p>}
          </>
        )}
      </div>
    </AdminOverlay>
  );
}

function CreditDialog({ candidate: c, role, production, published, profiles, busy, onClose, publish }: {
  candidate: Candidate; role: CastingRole; production: string; published: boolean; profiles: ProfileChoice[]; busy: boolean; onClose: () => void;
  publish: (input: { name: string; role: string; kind: string; profileSlug: string }) => Promise<unknown>;
}) {
  const [name, setName] = useState(c.name);
  const [credit, setCredit] = useState(role.title);
  const [kind, setKind] = useState("cast");
  const [profileSlug, setProfileSlug] = useState(profiles.find((p) => p.name.toLowerCase() === c.name.toLowerCase())?.slug ?? "");
  return (
    <AdminOverlay open onClose={onClose} title={`Credit ${c.name}`} className="max-h-[80vh] overflow-y-auto">
      <div className="space-y-5 p-6 md:p-8">
        <h2 className="font-display text-4xl leading-none">Credit {c.name}</h2>
        <p>{published ? `This adds their name to the ${production} page right away.` : `${production} is hidden, so the credit shows only once you publish it.`} Check how they want to be named first.</p>
        <AdminField label="Name to show"><AdminInput value={name} onChange={(e) => setName(e.target.value)} /></AdminField>
        <AdminField label="Credit" hint="The character or the job"><AdminInput value={credit} onChange={(e) => setCredit(e.target.value)} /></AdminField>
        <AdminField label="List under"><select value={kind} onChange={(e) => setKind(e.target.value)}><option value="cast">Cast</option><option value="crew">Crew</option></select></AdminField>
        <AdminField label="Link to a public profile" hint="Only people who already have a profile on the site">
          <select value={profileSlug} onChange={(e) => setProfileSlug(e.target.value)}><option value="">No link</option>{profiles.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}</select>
        </AdminField>
        <div className="flex flex-wrap gap-3">
          <WorkspaceButton variant="primary" disabled={busy || !name.trim() || !credit.trim()} onClick={() => void publish({ name, role: credit, kind, profileSlug }).then((ok) => ok && onClose())}>{published ? "Publish credit" : "Save credit"}</WorkspaceButton>
          <WorkspaceButton variant="ghost" onClick={onClose}>Close</WorkspaceButton>
        </div>
      </div>
    </AdminOverlay>
  );
}
