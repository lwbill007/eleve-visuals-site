export function BookingHero({ headline, subheadline, notes }: { headline: string; subheadline: string; notes: string[] }) {
  return (
    <section className="gutter pb-16 pt-36 md:pb-24 md:pt-44">
      <div className="container-wide">
        <h1 className="display-xl">{headline}</h1>
        <div className="mt-10 grid gap-10 md:mt-14 lg:grid-cols-12">
          <p className="max-w-xl text-lg leading-relaxed text-fog md:text-xl lg:col-span-5">{subheadline}</p>
          <ul className="border-t border-stone lg:col-span-6 lg:col-start-7">
            {notes.map((note) => (
              <li key={note} className="border-b border-stone py-4 leading-relaxed">{note}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
