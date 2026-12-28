"use client";

import { useState } from "react";
import Link from "next/link";
import { formatApplicationId } from "@/lib/session-application";

export function SessionApplicationSuccess({
  title,
  message,
  applicationId,
  volumeTitle,
}: {
  title: string;
  message: string;
  applicationId: string;
  volumeTitle: string;
}) {
  const [copied, setCopied] = useState(false);
  const displayId = formatApplicationId(applicationId);

  async function copyId() {
    try {
      await navigator.clipboard.writeText(displayId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }

  return (
    <div role="status">
      <p className="text-lg">Application received</p>
      <h2 className="display-lg mt-3">{title}</h2>
      <p className="mt-6 max-w-xl text-lg leading-relaxed">{message}</p>
      <div className="mt-10 max-w-xl bg-accent p-6 md:p-8">
        <p>Your reference for {volumeTitle}</p>
        <p className="mt-2 font-display text-4xl break-words">{displayId}</p>
        <button type="button" onClick={copyId} className="mt-5 min-h-12 border border-cream px-6 hover:bg-cream hover:text-ink">
          {copied ? "Copied" : "Copy it"}
        </button>
      </div>
      <Link href="/originals/sessions" className="mt-10 inline-flex min-h-14 items-center bg-cream px-9 text-ink hover:bg-cream-dim">
        Back to Sessions
      </Link>
    </div>
  );
}
