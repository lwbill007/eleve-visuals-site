"use client";

import { useState } from "react";
import Link from "next/link";
import { adminFetch } from "@/lib/admin-fetch";
import { useAdminToast } from "@/components/admin/AdminToast";
import { AdminPanel } from "@/components/admin/os/AdminOSComponents";
import { WorkspaceButton } from "@/components/admin/os/WorkspaceFrame";
import { emailComposerHref } from "@/lib/admin-operations";
import {
  POST_SHOOT_CHECKLIST,
  PRE_SHOOT_CHECKLIST,
  parseOps,
  type BookingOpsState,
  type BookingTask,
} from "@/lib/booking-command";
import { INQUIRY_STATUSES, INQUIRY_STATUS_LABELS, normalizeInquiryStatus } from "@/lib/types";

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const list = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").join(", ") : "");

export function BookingRecord({
  submissionId,
  status,
  data,
  notes,
  email,
  packageName,
  addOns,
  paid,
  onStatusChange,
}: {
  submissionId: string;
  status: string;
  data: Record<string, unknown>;
  notes: string;
  email: string;
  packageName: string;
  addOns: string;
  /** Total of confirmed payments, already formatted. Empty when there are none. */
  paid: string;
  onStatusChange: (status: string) => void;
}) {
  const { toast } = useAdminToast();
  const [ops, setOps] = useState<BookingOpsState>(() => parseOps(data));
  const [noteDraft, setNoteDraft] = useState(notes);
  const [savedNotes, setSavedNotes] = useState(notes);
  const [taskDraft, setTaskDraft] = useState("");
  const [clientLink, setClientLink] = useState("");
  const [busy, setBusy] = useState(false);

  const phone = text(data.phone);
  const dial = phone.replace(/[^\d+]/g, "");
  const instagram = text(data.instagram).replace(/^@/, "");
  const contract = data.contract as { status?: string; signedAt?: string; signerName?: string } | undefined;
  const signed = contract?.status === "signed";
  const tasks = ops.tasks ?? [];

  async function patch(body: Record<string, unknown>) {
    const res = await adminFetch("/api/admin/submissions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: submissionId, ...body }),
    }).catch(() => null);
    if (!res?.ok) toast("That didn’t save. Please try again.", "error");
    return Boolean(res?.ok);
  }

  async function saveOps(next: BookingOpsState) {
    const previous = ops;
    setOps(next);
    if (!(await patch({ ops: next }))) setOps(previous);
  }

  async function saveNotes() {
    if (noteDraft === savedNotes) return;
    if (await patch({ notes: noteDraft })) {
      setSavedNotes(noteDraft);
      toast("Notes saved.");
    }
  }

  function addTask(event: React.FormEvent) {
    event.preventDefault();
    const title = taskDraft.trim();
    if (!title) return;
    const task: BookingTask = { id: crypto.randomUUID(), title, priority: "medium", owner: "", dueDate: "", status: "todo" };
    setTaskDraft("");
    void saveOps({ ...ops, tasks: [...tasks, task] });
  }

  async function makeClientLink() {
    setBusy(true);
    const res = await adminFetch(`/api/admin/bookings/${submissionId}/client-access`, { method: "POST" }).catch(() => null);
    const body = (await res?.json().catch(() => null)) as { url?: string; error?: string } | null;
    setBusy(false);
    if (!res?.ok || !body?.url) return toast(body?.error || "Could not make the link.", "error");
    setClientLink(body.url);
    const copied = await navigator.clipboard.writeText(body.url).then(() => true, () => false);
    toast(copied ? "Link copied." : "Link ready.");
  }

  const asked = [
    ["Package", packageName],
    ["Extras", addOns],
    ["Date", [text(data.preferredDate), text(data.flexibleDate)].filter(Boolean).join(" · ")],
    ["Place", [text(data.location), text(data.sessionSetting)].filter(Boolean).join(" · ")],
    ["Length", text(data.duration)],
    ["Budget", text(data.budgetRange)],
    ["Timeline", text(data.projectTimeline)],
    ["Wants", list(data.deliverables)],
    ["Services", list(data.serviceTypes)],
    ["Purpose", text(data.purpose)],
    ["Goals", text(data.goals)],
    ["For", text(data.audience)],
    ["The idea", text(data.projectVision) || text(data.projectDetails)],
    ["The feeling", text(data.feelingPrompt)],
    ["Inspiration", text(data.inspirationPrompt)],
    ["Direction", text(data.creativeDirection)],
    ["References", [data.pinterestLink, data.moodBoardUrl, data.inspirationInstagram, data.driveLink].map(text).filter(Boolean).join("\n")],
    ["Heard about you", text(data.referralSource)],
    ["Campaign", text(data.campaign)],
  ].filter(([, value]) => value);

  const contact = [
    ["Email", email, email && `mailto:${email}`],
    ["Phone", phone, dial && `tel:${dial}`],
    ["Instagram", instagram && `@${instagram}`, instagram && `https://instagram.com/${encodeURIComponent(instagram)}`],
    ["Business", text(data.businessName), ""],
    ["Website", text(data.website), ""],
  ].filter(([, value]) => value);

  return (
    <div>
      <div className="mb-10 flex flex-wrap items-end gap-x-8 gap-y-5 bg-accent p-5 lg:p-7">
        <label className="min-w-56 flex-1">
          <span className="mb-2 block text-sm">Stage</span>
          <select
            value={normalizeInquiryStatus(status)}
            onChange={(e) => onStatusChange(e.target.value)}
            aria-label="Project stage"
            className="border-0! border-b-2! border-cream! bg-transparent! px-0! py-1! font-display text-4xl"
          >
            {INQUIRY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {INQUIRY_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          {email ? (
            <Link
              href={emailComposerHref({ email, name: text(data.fullName), source: "booking" })}
              className="inline-flex min-h-12 items-center bg-cream px-6 text-ink"
            >
              Email
            </Link>
          ) : null}
          {dial ? <a href={`tel:${dial}`} className="inline-flex min-h-12 items-center border border-cream px-6">Call</a> : null}
          {dial ? <a href={`sms:${dial}`} className="inline-flex min-h-12 items-center border border-cream px-6">Text</a> : null}
        </div>
      </div>

      <div className="grid gap-x-14 xl:grid-cols-[1.4fr_1fr]">
        <div>
          <AdminPanel title="What they asked for">
            <dl>
              {asked.map(([label, value]) => (
                <div key={label} className="grid gap-1 border-b border-stone py-3 sm:grid-cols-[9rem_1fr] sm:gap-6">
                  <dt className="text-sm text-fog">{label}</dt>
                  <dd className="max-w-prose break-words whitespace-pre-line">{value}</dd>
                </div>
              ))}
            </dl>
          </AdminPanel>
          <AdminPanel title="Shoot checklist">
            <div className="grid gap-8 sm:grid-cols-2">
              {(
                [
                  ["Before", "pre:", PRE_SHOOT_CHECKLIST],
                  ["After", "post:", POST_SHOOT_CHECKLIST],
                ] as const
              ).map(([title, prefix, items]) => (
                <fieldset key={title}>
                  <legend className="mb-2 font-display text-xl">{title}</legend>
                  {items.map((item) => (
                    <Check
                      key={item}
                      label={item}
                      checked={Boolean(ops.checklist?.[prefix + item])}
                      onChange={(on) => void saveOps({ ...ops, checklist: { ...ops.checklist, [prefix + item]: on } })}
                    />
                  ))}
                </fieldset>
              ))}
            </div>
          </AdminPanel>
        </div>

        <div>
          <AdminPanel title="Contact">
            <dl>
              {contact.map(([label, value, href]) => (
                <div key={label} className="grid grid-cols-[6rem_1fr] gap-4 border-b border-stone py-3">
                  <dt className="text-sm text-fog">{label}</dt>
                  <dd className="min-w-0 break-words">
                    {href ? <a href={href} className="underline underline-offset-4">{value}</a> : value}
                  </dd>
                </div>
              ))}
            </dl>
            {email ? (
              <Link href={`/admin/crm/${encodeURIComponent(email)}`} className="mt-4 inline-block underline underline-offset-4">
                Everything from this client
              </Link>
            ) : null}
          </AdminPanel>

          <AdminPanel title="Private notes">
            <textarea
              rows={5}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              onBlur={() => void saveNotes()}
              aria-label="Private notes"
              placeholder="Only you see this. Saves when you click away."
            />
          </AdminPanel>

          <AdminPanel title="To do">
            {tasks.map((task) => (
              <Check
                key={task.id}
                label={task.title}
                checked={task.status === "done"}
                onChange={(on) =>
                  void saveOps({ ...ops, tasks: tasks.map((t) => (t.id === task.id ? { ...t, status: on ? "done" : "todo" } : t)) })
                }
              />
            ))}
            <form onSubmit={addTask} className="mt-3 flex gap-2">
              <input value={taskDraft} onChange={(e) => setTaskDraft(e.target.value)} aria-label="New task" placeholder="Add something to do" />
              <WorkspaceButton type="submit">Add</WorkspaceButton>
            </form>
          </AdminPanel>

          <AdminPanel title="Contract and payment">
            <p>
              {signed
                ? `Contract signed${contract?.signerName ? ` by ${contract.signerName}` : ""}${contract?.signedAt ? ` on ${new Date(contract.signedAt).toLocaleDateString()}` : ""}.`
                : "Contract not signed yet."}{" "}
              {paid ? `${paid} paid.` : "No payment received yet."}
            </p>
            {signed ? (
              <a href={`/api/contracts/${submissionId}`} target="_blank" rel="noreferrer" className="mt-3 inline-block underline underline-offset-4">
                View signed contract
              </a>
            ) : null}
            <p className="mt-4 text-sm text-fog">Your client signs and pays the deposit on their own private page.</p>
            <div className="mt-3">
              <WorkspaceButton onClick={() => void makeClientLink()} disabled={busy}>
                {busy ? "Making link…" : "Get their private link"}
              </WorkspaceButton>
            </div>
            {clientLink ? (
              <p className="mt-3 text-sm break-all">
                {clientLink}{" "}
                {email ? (
                  <a
                    href={`mailto:${email}?subject=${encodeURIComponent("Your ÉLEVÉ booking")}&body=${encodeURIComponent(clientLink)}`}
                    className="underline underline-offset-4"
                  >
                    Email it
                  </a>
                ) : null}
              </p>
            ) : null}
          </AdminPanel>

          {ops.internalLog?.length ? (
            <AdminPanel title="Earlier updates">
              <ul className="space-y-3">
                {ops.internalLog.map((entry) => (
                  <li key={entry.at}>
                    <span className="block text-sm text-fog">{new Date(entry.at).toLocaleDateString()}</span>
                    {entry.text}
                  </li>
                ))}
              </ul>
            </AdminPanel>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-3">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className={checked ? "text-fog line-through" : ""}>{label}</span>
    </label>
  );
}
