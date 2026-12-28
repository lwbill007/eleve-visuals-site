import Link from "next/link";

export default function NotFound() {
  return (
    <section className="section-padding pt-36! md:pt-44!">
      <div className="container-wide">
        <h1 className="display-xl">This page isn&rsquo;t here.</h1>
        <p className="mt-8 max-w-xl text-lg leading-relaxed text-fog md:text-xl">It may have moved, or the address has a typo.</p>
        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Link href="/portfolio" className="inline-flex min-h-14 items-center bg-cream px-9 text-ink hover:bg-accent">See the work</Link>
          <Link href="/" className="inline-flex min-h-11 items-center underline underline-offset-8">Go to the homepage</Link>
        </div>
      </div>
    </section>
  );
}
