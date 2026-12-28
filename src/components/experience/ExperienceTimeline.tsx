import type { HomepageProcessStep } from "@/lib/types";

export function ExperienceTimeline({ stages }: { stages: HomepageProcessStep[] }) {
  if (stages.length === 0) return null;

  return (
    <section className="section-padding bg-cream text-ink">
      <div className="container-wide">
        <h2 className="sr-only">The stages of working together</h2>
        <ol className="border-t border-ink">
          {stages.map((stage) => (
            <li key={`${stage.step}-${stage.title}`} className="grid gap-3 border-b border-ink/30 py-8 md:grid-cols-12 md:items-baseline md:py-10">
              <span className="text-ink/65 md:col-span-1">{stage.step}</span>
              <h3 className="font-display text-[clamp(2.6rem,6vw,7rem)] leading-[0.92] tracking-[-0.035em] md:col-span-7">{stage.title}</h3>
              <p className="max-w-lg text-lg leading-relaxed text-ink/75 md:col-span-4">{stage.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
