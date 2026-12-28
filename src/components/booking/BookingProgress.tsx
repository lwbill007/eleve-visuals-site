import { BOOKING_STEPS } from "@/lib/booking";
import { cn } from "@/lib/utils";

export function BookingProgress({ currentStep }: { currentStep: number }) {
  const label = BOOKING_STEPS[currentStep - 1]?.label ?? "";
  return (
    <div
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={BOOKING_STEPS.length}
      aria-valuenow={currentStep}
      aria-label={`Step ${currentStep} of ${BOOKING_STEPS.length}: ${label}`}
    >
      <p className="mb-3 md:hidden">
        Step {currentStep} of {BOOKING_STEPS.length}: {label}
      </p>
      <div className="grid grid-cols-4 gap-2 md:gap-4" aria-hidden>
        {BOOKING_STEPS.map((step) => (
          <div key={step.id} className={cn("border-t-4 pt-3", step.id <= currentStep ? "border-cream" : "border-stone text-fog")}>
            <span className="hidden font-display text-2xl md:block">{step.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
