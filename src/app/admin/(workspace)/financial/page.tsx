"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
  WorkspaceToolbar,
} from "@/components/admin/os/WorkspaceFrame";

interface PaymentRow {
  id: string;
  amount: number;
  currency: string;
  status: string;
  customerEmail: string;
  description: string;
  source: string;
  verificationStatus: "pending" | "verified" | "rejected";
  reconciledAt: string | null;
  paidAt: string;
}

export default function FinancialCenterPage() {
  const { toast } = useAdminToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState<{
    today: number;
    thisMonth: number;
    total: number;
    count: number;
    hasPayments: boolean;
    pendingManualCount: number;
    pendingManual: number;
  } | null>(null);
  const [stripe, setStripe] = useState<{
    health: string;
    connected: boolean;
    missing: string[];
  } | null>(null);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [amount, setAmount] = useState("");
  const [email, setEmail] = useState("");
  const [desc, setDesc] = useState("");
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminFetch("/api/admin/payments");
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setSummary(data.summary);
      setStripe(data.stripe);
      setPayments(data.payments ?? []);
    } catch {
      setError("Could not load Payments.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return payments;
    return payments.filter(
      (p) =>
        p.customerEmail.toLowerCase().includes(n) ||
        p.description.toLowerCase().includes(n) ||
        p.source.toLowerCase().includes(n)
    );
  }, [payments, q]);

  async function addManual() {
    const amountDollars = Number(amount);
    if (!Number.isFinite(amountDollars) || amountDollars <= 0) {
      toast("Enter a valid amount.", "error");
      return;
    }
    const res = await adminFetch("/api/admin/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amountDollars,
        customerEmail: email,
        description: desc || "Manual entry",
      }),
    });
    if (res.ok) {
      toast("Payment added. Confirm it below once the money is in.");
      setAmount("");
      setEmail("");
      setDesc("");
      void load();
    } else toast("Could not save payment.", "error");
  }

  async function reconcile(paymentId: string, verificationStatus: "verified" | "rejected") {
    const res = await adminFetch("/api/admin/payments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentId, verificationStatus }),
    });
    if (!res.ok) {
      toast("Could not update that payment.", "error");
      return;
    }
    toast(verificationStatus === "verified" ? "Payment confirmed." : "Payment rejected.");
    void load();
  }

  return (
    <AdminShell title="Payments">
      <WorkspaceChrome
        title="Payments"
        description="Money that has actually arrived. Payments you type in count once you confirm them."
        onRefresh={() => void load()}
        refreshing={loading}
      >
        {loading && !summary ? (
          <WorkspaceLoading />
        ) : error ? (
          <WorkspaceError message={error} onRetry={() => void load()} />
        ) : (
          <div className="space-y-10">
            <dl className="grid border-y border-cream sm:grid-cols-3">
              {(
                [
                  ["today", summary?.today],
                  ["this month", summary?.thisMonth],
                  ["all time", summary?.total],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="flex flex-col-reverse justify-end py-5">
                  <dt className="mt-1 text-sm text-fog">{label}</dt>
                  <dd className="font-display text-6xl leading-none">${(value ?? 0).toLocaleString()}</dd>
                </div>
              ))}
            </dl>

            <p className="text-sm">
              {stripe?.connected
                ? "Card payments through Stripe are connected."
                : "Card payments through Stripe are not connected, so only payments you type in show here."}
            </p>

            {(summary?.pendingManualCount ?? 0) > 0 ? (
              <div className=" border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-fog">
                {summary!.pendingManualCount} manual payment{summary!.pendingManualCount === 1 ? "" : "s"} · $
                {summary!.pendingManual.toLocaleString()} waiting for you to confirm.
              </div>
            ) : null}

            <AdminPanel
              title="Add a payment"
              subtitle="For cash, Zelle and anything outside Stripe."
            >
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Amount in dollars"
                  aria-label="Amount in dollars"
                  inputMode="decimal"
                  className=" border border-stone/40 bg-charcoal px-3 py-2 text-sm text-cream"
                />
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Client email"
                  aria-label="Client email"
                  className=" border border-stone/40 bg-charcoal px-3 py-2 text-sm text-cream"
                />
                <input
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="What it was for"
                  aria-label="What it was for"
                  className=" border border-stone/40 bg-charcoal px-3 py-2 text-sm text-cream"
                />
              </div>
              <WorkspaceButton variant="primary" onClick={() => void addManual()} className="mt-3">
                Record payment
              </WorkspaceButton>
            </AdminPanel>

            <AdminPanel
              title="All payments"
               subtitle={filtered.length ? `${filtered.length} shown` : undefined}
            >
              <WorkspaceToolbar
                search={q}
                onSearch={setQ}
                searchPlaceholder="Search payments"
              />
              {filtered.length === 0 ? (
                <WorkspaceEmpty
                  title="No payments yet"
                  detail="Payments show here as they come in, or when you add one above."
                />
              ) : (
                <ul className="divide-y divide-stone/15">
                  {filtered.map((p) => (
                    <li
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                    >
                      <div>
                        <p className="text-cream">
                          ${p.amount.toLocaleString()}{" "}
                          <span className="text-xs text-muted ">{p.status}</span>
                          <span className="ml-2 text-xs text-muted ">
                            {p.verificationStatus}
                          </span>
                        </p>
                        <p className="text-xs text-fog">
                          {p.customerEmail || "—"} · {p.description || p.source}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {p.source === "manual" && p.verificationStatus === "pending" ? (
                          <>
                            <WorkspaceButton
                              variant="secondary"
                              onClick={() => void reconcile(p.id, "verified")}
                            >
                              Confirm
                            </WorkspaceButton>
                            <WorkspaceButton
                              variant="ghost"
                              onClick={() => void reconcile(p.id, "rejected")}
                            >
                              Reject
                            </WorkspaceButton>
                          </>
                        ) : null}
                        <p className="text-xs text-muted">{new Date(p.paidAt).toLocaleString()}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </AdminPanel>
          </div>
        )}
      </WorkspaceChrome>
    </AdminShell>
  );
}
