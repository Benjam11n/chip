import { useState } from "react";

import { CHIP_HEIGHT, CHIP_WIDTH, SideChip } from "~/components/table/chips.tsx";
import { CHIP_DENOMINATIONS } from "~/lib/chips.ts";

/** Chip value and how many, left to right. Phones show only the columns marked `narrow`. */
const COLUMNS = [
  { value: 5, count: 3, narrow: true },
  { value: 1, count: 2 },
  { value: 25, count: 4, narrow: true },
  { value: 100, count: 3 },
  { value: 5, count: 6 },
  { value: 500, count: 5, narrow: true },
  { value: 1000, count: 9, narrow: true },
  { value: 25, count: 12, narrow: true },
  { value: 5000, count: 15 },
  { value: 5, count: 19 },
  { value: 25_000, count: 23 },
  { value: 100, count: 27 },
];

function Column({ value, count, index }: { value: number; count: number; index: number }) {
  const [left, setLeft] = useState(count);
  const [knocked, setKnocked] = useState<number[]>([]);
  // Counts refills, so that every chip of a new stack drops in.
  const [stack, setStack] = useState(0);
  const chip = CHIP_DENOMINATIONS.find((c) => c.value === value);
  if (!chip) return null;
  const height = count * CHIP_HEIGHT;
  const topOf = (i: number) => height - (i + 1) * CHIP_HEIGHT;

  // The last chip brings the whole stack back.
  const knockOff = () => {
    setKnocked((now) => [...now.filter((i) => i !== left - 1), left - 1]);
    setLeft(left > 1 ? left - 1 : count);
    if (left === 1) setStack(stack + 1);
  };

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- a toy inside an aria-hidden drawing
    <svg
      className={`relative block w-full cursor-pointer overflow-visible ${knocked.length > 0 ? "z-10" : ""}`}
      onClick={knockOff}
      viewBox={`0 0 ${CHIP_WIDTH} ${height}`}
    >
      {Array.from({ length: left }, (_, i) => (
        // oxlint-disable-next-line react/no-array-index-key -- position is identity here
        <g key={`${stack}-${i}`} transform={`translate(0 ${topOf(i)})`}>
          <SideChip chip={chip} column={index} index={i} />
        </g>
      ))}
      {knocked.map((i) => (
        <g className="pointer-events-none" key={`off-${i}`} transform={`translate(0 ${topOf(i)})`}>
          <g
            className="origin-center animate-knock-off [transform-box:fill-box]"
            onAnimationEnd={() => setKnocked((now) => now.filter((k) => k !== i))}
          >
            <SideChip chip={chip} column={index} index={i} landing={false} />
          </g>
        </g>
      ))}
    </svg>
  );
}

/** Chips across the whole page. Tap a stack to knock one off. */
export function Skyline() {
  return (
    <div aria-hidden className="flex w-full items-end gap-[0.7%] select-none">
      {COLUMNS.map((column, index) => (
        <div
          className={`min-w-0 flex-1 ${column.narrow ? "" : "hidden lg:block"}`}
          // oxlint-disable-next-line react/no-array-index-key -- the list never changes
          key={index}
        >
          <Column {...column} index={index} />
        </div>
      ))}
    </div>
  );
}
