"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function InvitationReply({ token }: { token: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function answer(response: "yes" | "no") {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/casting/invitation", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, response, note }) });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok && res.status !== 409 && res.status !== 410) throw new Error(data.error);
      window.scrollTo(0, 0);
      router.refresh();
    } catch (e) {
      setError((e instanceof Error && e.message) || "Your answer was not saved. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="note">Anything we should know? (optional)</label>
        <textarea id="note" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} className="mt-2 w-full border border-stone bg-transparent p-3" />
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={busy} onClick={() => void answer("yes")} className="min-h-14 bg-cream px-9 text-ink hover:bg-cream-dim disabled:opacity-50">Yes, I&rsquo;m interested</button>
        <button type="button" disabled={busy} onClick={() => void answer("no")} className="min-h-14 border border-cream px-9 disabled:opacity-50">No, thank you</button>
      </div>
      {error && <p role="alert" className="text-red-300">{error}</p>}
    </div>
  );
}
