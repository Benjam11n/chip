import NumberFlow from "@number-flow/react";

import { formatChips } from "~/lib/format.ts";

/** A number that rolls to its new value. Screen readers get the plain number. */
export function Amount({ value }: { value: number }) {
  return (
    <>
      <span className="sr-only">{formatChips(value)}</span>
      <NumberFlow
        aria-hidden
        className="[--number-flow-mask-height:0.12em]"
        data-value={value}
        locales="en-US"
        spinTiming={{ duration: 500, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }}
        value={value}
        willChange
      />
    </>
  );
}
