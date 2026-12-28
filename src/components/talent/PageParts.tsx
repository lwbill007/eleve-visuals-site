import Link from "next/link";

export function PageIntro({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="section-padding pt-36! pb-14! md:pt-44!">
      <div className="container-wide">
        <h1 className="display-xl">{title}</h1>
        <div className="mt-8 max-w-2xl space-y-4 text-lg leading-relaxed text-fog md:text-xl">{children}</div>
      </div>
    </section>
  );
}

export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center text-cream underline decoration-accent underline-offset-8 hover:text-accent">
      {children}
    </Link>
  );
}

const TONES = {
  dark: "border-t border-stone/40",
  light: "bg-cream text-ink [&_a]:text-ink! [&_p]:text-ink! [&_li]:border-ink/25! [&_ol]:border-ink!",
  gold: "bg-accent text-ink [&_a]:text-ink! [&_a]:decoration-ink! [&_p]:text-ink!",
};

/** Ruled two-column block: heading left, content right. */
export function Row({ title, children, tone = "dark" }: { title: string; children: React.ReactNode; tone?: keyof typeof TONES }) {
  return (
    <section className={`section-padding ${TONES[tone]}`}>
      <div className="container-wide grid gap-8 lg:grid-cols-12">
        <h2 className="display-lg lg:col-span-5">{title}</h2>
        <div className="lg:col-span-7">{children}</div>
      </div>
    </section>
  );
}
