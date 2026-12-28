"use client";

import { useState } from "react";
import type { FaqItem } from "@/lib/types";
import { cn } from "@/lib/utils";

export function FAQ({ items, headline = "Questions, answered." }: { items: FaqItem[]; headline?: string }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  if (items.length === 0) return null;

  return (
    <section className="section-padding bg-cream text-ink">
      <div className="container-wide">
        <h2 className="display-lg">{headline}</h2>
        <div className="mt-12 border-t border-ink md:mt-16">
          {items.map((item, i) => {
            const open = openIndex === i;
            return (
              <div key={item.question} className="border-b border-ink/30">
                <h3>
                  <button
                    id={`faq-button-${i}`}
                    type="button"
                    className="flex w-full items-center justify-between gap-6 py-6 text-left font-display text-2xl leading-tight hover:text-accent-dim md:py-7 md:text-4xl"
                    onClick={() => setOpenIndex(open ? null : i)}
                    aria-expanded={open}
                    aria-controls={`faq-panel-${i}`}
                  >
                    {item.question}
                    <svg viewBox="0 0 16 16" className={cn("h-5 w-5 shrink-0 transition-transform duration-300", open && "rotate-45")} aria-hidden>
                      <path d="M8 1v14M1 8h14" stroke="currentColor" strokeWidth="1.4" />
                    </svg>
                  </button>
                </h3>
                <div id={`faq-panel-${i}`} role="region" aria-labelledby={`faq-button-${i}`} hidden={!open}>
                  <p className="max-w-3xl pb-8 text-lg leading-relaxed text-ink/75">{item.answer}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
