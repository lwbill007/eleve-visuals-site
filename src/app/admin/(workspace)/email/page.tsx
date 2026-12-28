"use client";

import { useCallback, useEffect, useState } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import { AdminShell } from "@/components/admin/AdminShell";
import { useAdminToast } from "@/components/admin/AdminToast";
import { AdminPanel } from "@/components/admin/os/AdminOSComponents";
import {
  WorkspaceButton,
  WorkspaceChrome,
  WorkspaceEmpty,
  WorkspaceError,
  WorkspaceLoading,
} from "@/components/admin/os/WorkspaceFrame";

interface Template {
  id: string;
  name: string;
  subject: string;
}

export default function EmailPage() {
  const { toast } = useAdminToast();
  const [ready, setReady] = useState(false);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [recent, setRecent] = useState<
    { id: string; recipient: string; subject: string; status: string; createdAt: string }[]
  >([]);
  const [to, setTo] = useState("");
  const [name, setName] = useState("");
  const [templateId, setTemplateId] = useState("follow_up_booking");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminFetch("/api/admin/email/send");
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setReady(Boolean(data.ready));
      setTemplates(data.templates ?? []);
      setRecent(data.recent ?? []);
      const requestedTemplate =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("template")
          : null;
      if (
        requestedTemplate &&
        data.templates?.some((template: Template) => template.id === requestedTemplate)
      ) {
        setTemplateId(requestedTemplate);
      } else if (data.templates?.[0]) {
        setTemplateId(data.templates[0].id);
      }
    } catch {
      setError("Could not load email.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setTo(params.get("to")?.trim() ?? "");
    setName(params.get("name")?.trim() ?? "");
    void load();
  }, [load]);

  async function send() {
    setSending(true);
    try {
      const res = await adminFetch("/api/admin/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to, name, templateId }),
      });
      const data = (await res.json().catch(() => null)) as
        | { to?: string; error?: string }
        | null;
      if (!res.ok) throw new Error(data?.error || "Send failed.");
      toast(`Sent to ${data?.to || to}`);
      setTo("");
      await load();
    } catch (sendError) {
      toast(sendError instanceof Error ? sendError.message : "Send failed.", "error");
    } finally {
      setSending(false);
    }
  }

  return (
    <AdminShell title="Email">
      <WorkspaceChrome
        title="Email"
        description="Send one of your ready-made emails to a client."
        onRefresh={() => void load()}
        refreshing={loading}
      >
        {loading && templates.length === 0 ? (
          <WorkspaceLoading />
        ) : error ? (
          <WorkspaceError message={error} onRetry={() => void load()} />
        ) : (
          <>
            
            {!ready && (
              <div
                className="mb-6 border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-fog"
                role="status"
              >
                Email sending isn’t set up on this copy of the site, so nothing can be sent from here.
              </div>
            )}

            <AdminPanel title="Write" className="mb-8">
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  placeholder="Recipient email"
                  aria-label="Recipient email"
                  className=" border border-stone/40 bg-charcoal px-3 py-2 text-sm text-cream"
                />
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Name (optional)"
                  aria-label="Recipient name"
                  className=" border border-stone/40 bg-charcoal px-3 py-2 text-sm text-cream"
                />
                <select
                  value={templateId}
                  onChange={(e) => setTemplateId(e.target.value)}
                  aria-label="Email template"
                  className=" border border-stone/40 bg-charcoal px-3 py-2 text-sm text-cream sm:col-span-2"
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} — {t.subject}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-3">
                <WorkspaceButton
                  variant="primary"
                  disabled={sending || !to || !ready}
                  onClick={() => void send()}
                >
                  {sending ? "Sending…" : "Send email"}
                </WorkspaceButton>
              </div>
            </AdminPanel>

            <AdminPanel title="Sent" className="mb-8">
              {recent.length === 0 ? (
                <WorkspaceEmpty
                  title="Nothing sent yet"
                  detail="Emails you send from here are listed with the date."
                />
              ) : (
                <ul className="space-y-2 text-sm">
                  {recent.map((r) => (
                    <li
                      key={r.id}
                      className="flex flex-wrap justify-between gap-2 border-b border-stone/15 py-2"
                    >
                      <span className="text-cream">
                        {r.recipient || "—"} · {r.subject || r.status}
                      </span>
                      <span className="text-xs text-muted">
                        {r.status} · {new Date(r.createdAt).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </AdminPanel>
          </>
        )}
      </WorkspaceChrome>
    </AdminShell>
  );
}
