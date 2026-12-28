"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Admin route error:", error);
  }, [error]);

  return (
    <div role="alert" className="max-w-xl py-16">
      <h1 className="font-display text-5xl leading-none">This page didn&rsquo;t load</h1>
      <p className="mt-5 text-fog">Nothing was lost. Try again, or go back to Home.</p>
      {error.digest ? <p className="mt-2 text-sm text-fog">Reference {error.digest}</p> : null}
      <div className="mt-8 flex gap-3">
        <button type="button" onClick={reset} className="min-h-12 bg-cream px-6 text-ink">Try again</button>
        <Link href="/admin" className="inline-flex min-h-12 items-center border border-cream px-6">Home</Link>
      </div>
    </div>
  );
}
