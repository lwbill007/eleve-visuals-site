"use client";

import { useState } from "react";

export function ShareActions({ title, url }: { title: string; url: string }) {
  const [message, setMessage] = useState("");
  async function share() {
    try {
      if (navigator.share) return await navigator.share({ title, url });
      await navigator.clipboard.writeText(url);
      setMessage("Link copied");
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setMessage("Could not share. Copy the address from your browser.");
    }
  }
  return (
    <span className="inline-flex items-center gap-4">
      <button type="button" onClick={share} className="min-h-11 text-sm text-cream underline decoration-accent underline-offset-8 hover:text-accent">
        Share
      </button>
      <span role="status" className="text-sm text-fog">{message}</span>
    </span>
  );
}
