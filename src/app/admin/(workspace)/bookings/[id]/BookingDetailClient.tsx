"use client";

import { useEffect, useState } from "react";
import { useAdminToast } from "@/components/admin/AdminToast";
import { WorkspaceChrome } from "@/components/admin/os/WorkspaceFrame";
import { BookingRecord } from "@/components/admin/booking/BookingRecord";
import { adminFetch } from "@/lib/admin-fetch";
import { formatInquiryId } from "@/lib/booking";

export function BookingDetailClient({
  submission,
  ...record
}: {
  submission: {
    id: string;
    status: string;
    notes: string;
    read: boolean;
    createdAt: string;
    contactEmail: string;
    data: Record<string, unknown>;
  };
  packageName: string;
  addOns: string;
  paid: string;
}) {
  const { toast } = useAdminToast();
  const [status, setStatus] = useState(submission.status);
  const { data } = submission;
  const email = submission.contactEmail || (typeof data.email === "string" ? data.email : "");
  const name = (typeof data.fullName === "string" && data.fullName) || email || "Booking";

  useEffect(() => {
    if (submission.read) return;
    void adminFetch("/api/admin/submissions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: submission.id, read: true }),
    });
  }, [submission.id, submission.read]);

  async function updateStatus(next: string) {
    const res = await adminFetch("/api/admin/submissions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: submission.id, status: next }),
    }).catch(() => null);
    if (!res?.ok) {
      const body = (await res?.json().catch(() => null)) as { error?: string } | null;
      return toast(body?.error || "Could not change the stage.", "error");
    }
    setStatus(next);
    toast("Stage changed.");
  }

  return (
    <WorkspaceChrome
      title={name}
      description={`Inquiry ${formatInquiryId(submission.id)}, sent ${new Date(submission.createdAt).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "America/Los_Angeles" })}`}
    >
      <BookingRecord
        submissionId={submission.id}
        status={status}
        data={data}
        notes={submission.notes}
        email={email}
        onStatusChange={(next) => void updateStatus(next)}
        {...record}
      />
    </WorkspaceChrome>
  );
}
