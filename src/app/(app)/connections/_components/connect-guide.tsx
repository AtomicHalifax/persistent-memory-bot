import { connectGuideSteps } from "~/app/(app)/connections/_components/connect-guide-steps";
import { IconArrowRight } from "~/design-system/icons";

/** How to connect an app, as four pictures in the order they happen. */
export function ConnectGuide({ id }: { id: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mb-8">
      <h2 id={`${id}-title`} className="mb-3 text-heading text-ink">
        Connect an app in four steps
      </h2>
      <ol className="grid gap-x-7 gap-y-6 sm:grid-cols-2 xl:grid-cols-4">
        {connectGuideSteps.map((step, index) => (
          <li key={step.title} className="relative flex flex-col gap-3">
            <div
              aria-hidden
              className="flex h-36 items-center justify-center rounded-box border border-line bg-sunken p-4"
            >
              {step.picture}
            </div>
            {index < connectGuideSteps.length - 1 ? (
              // Sits in the gap between two pictures, so the eye goes to the next one.
              <span
                aria-hidden
                className="absolute top-18 -right-5.5 hidden -translate-y-1/2 text-ink-tertiary xl:block [&_svg]:size-4"
              >
                <IconArrowRight />
              </span>
            ) : null}
            <div className="flex flex-col gap-0.5">
              <h3 className="text-body font-medium text-ink">
                {index + 1}. {step.title}
              </h3>
              <p className="text-label font-normal text-ink-secondary">
                {step.text}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
