import { cn } from "@/lib/utils";
import { APPLICATION_STEPS } from "@/lib/session-application";

export function SessionApplicationProgress({ currentStep }: { currentStep: number }) {
  return (
    <div className="mb-10">
      <p className="mb-3">
        Step {currentStep} of {APPLICATION_STEPS.length}: {APPLICATION_STEPS[currentStep - 1]?.label}
      </p>
      <div className="flex gap-2" aria-hidden>
        {APPLICATION_STEPS.map((step) => (
          <div key={step.id} className={cn("h-1 flex-1", step.id <= currentStep ? "bg-cream" : "bg-stone")} />
        ))}
      </div>
    </div>
  );
}
