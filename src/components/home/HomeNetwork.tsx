import Link from "next/link";

export function HomeNetwork({ openCalls }: { openCalls: number }) {
  const rows = [
    {
      title: "Open Casting",
      line: openCalls > 0 ? `${openCalls} ${openCalls === 1 ? "production is" : "productions are"} casting now.` : "No open roles right now. Join the network to be considered next.",
      href: "/casting",
      action: "See casting",
    },
    { title: "Join Our Talent Network", line: "Apply for future productions.", href: "/talent/apply", action: "Apply" },
    { title: "Become a Muse", line: "Build with us consistently.", href: "/muse", action: "About the program" },
  ];
  return (
    <section className="bg-accent px-5 py-20 text-ink md:px-8 md:py-32 lg:px-12" aria-labelledby="home-network">
      <h2 id="home-network" className="font-display text-[clamp(3.4rem,10vw,12rem)] leading-[0.84] tracking-[-0.05em] text-balance">
        Find your place at ÉLEVÉ.
      </h2>
      <ul className="mt-14 grid gap-10 md:mt-24 md:grid-cols-3 md:gap-8">
        {rows.map((row) => (
          <li key={row.href} className="border-t border-ink">
            <Link href={row.href} className="group flex h-full flex-col pt-5">
              <span className="font-display text-4xl leading-none md:text-5xl">{row.title}</span>
              <span className="mt-4 mb-8 block max-w-xs text-lg leading-snug">{row.line}</span>
              <span className="mt-auto inline-flex min-h-12 w-fit items-center bg-ink px-6 text-cream group-hover:bg-cream group-hover:text-ink">{row.action}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
