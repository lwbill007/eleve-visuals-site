import Link from "next/link";
import { formatInquiryId } from "@/lib/booking";

export function BookingSuccess({
  title,
  message,
  nextSteps,
  inquiryId,
  packageName,
}: {
  title: string;
  message: string;
  nextSteps: string[];
  inquiryId?: string;
  packageName?: string;
}) {
  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <div className="lg:col-span-7" role="status">
        <p className="text-lg">Inquiry received</p>
        <h2 className="display-lg mt-3">{title || "Welcome to ÉLEVÉ."}</h2>
        <p className="mt-8 max-w-xl text-lg leading-relaxed">{message}</p>
        <dl className="mt-10 max-w-xl border-t border-cream">
          {packageName ? (
            <div className="flex justify-between gap-6 border-b border-stone py-4">
              <dt className="text-fog">Package</dt>
              <dd>{packageName}</dd>
            </div>
          ) : null}
          {inquiryId ? (
            <div className="flex justify-between gap-6 border-b border-stone py-4">
              <dt className="text-fog">Your reference</dt>
              <dd>{formatInquiryId(inquiryId)}</dd>
            </div>
          ) : null}
        </dl>
        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Link href="/portfolio" className="inline-flex min-h-14 items-center bg-cream px-9 text-ink hover:bg-cream-dim">See the work</Link>
          <Link href="/contact" className="underline underline-offset-4">Ask a question</Link>
        </div>
      </div>
      <div className="bg-accent p-6 md:p-10 lg:col-span-5">
        <h3 className="font-display text-3xl md:text-4xl">What happens next</h3>
        <ol className="mt-6 border-t border-cream">
          {nextSteps.map((step, i) => (
            <li key={step} className="flex gap-5 border-b border-cream/25 py-4 leading-relaxed">
              <span className="font-display text-2xl leading-none">{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
