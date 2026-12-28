import { formatPackageRate, type BookingPackage } from "@/lib/booking-packages";

/** The chosen package, on gold, so it stays in view while the rest is filled in. */
export function BookingScopeSummary({
  pkg,
  onChange,
  heading = "Your package",
}: {
  pkg: BookingPackage;
  onChange?: () => void;
  heading?: string;
}) {
  return (
    <aside className="bg-accent p-6 md:p-8">
      <h3>{heading}</h3>
      <p className="mt-2 font-display text-4xl leading-none">{pkg.name}</p>
      <p className="mt-3 text-lg">From {formatPackageRate(pkg)}</p>
      <ul className="mt-6 border-t border-cream">
        {pkg.included.map((item) => (
          <li key={item} className="border-b border-cream/25 py-2.5 leading-snug">{item}</li>
        ))}
      </ul>
      <p className="mt-5">Delivery: {pkg.estimatedTimeline}</p>
      <details className="mt-3">
        <summary className="min-h-11 cursor-pointer py-2.5 underline underline-offset-4">What costs extra</summary>
        <ul className="list-disc space-y-1.5 pl-5 leading-snug">
          {pkg.notIncluded.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </details>
      {onChange ? (
        <button type="button" onClick={onChange} className="mt-5 min-h-12 border border-cream px-6 hover:bg-cream hover:text-ink">
          Change package
        </button>
      ) : null}
    </aside>
  );
}
