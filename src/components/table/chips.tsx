import type { Chip, ChipCount } from "~/lib/chips.ts";
import { formatChips } from "~/lib/format.ts";

export const CHIP_WIDTH = 34;
export const CHIP_HEIGHT = 6;
const MAX_COLUMN = 10;

/** One chip seen from the side. Its place in the pile nudges it and turns its edge spots. */
export function SideChip({
  chip,
  column,
  index,
  landing = true,
}: {
  chip: Chip;
  column: number;
  index: number;
  /** Drops into place when it first appears. */
  landing?: boolean;
}) {
  const seed = (index * 7 + chip.value * 3 + column * 5) % 11;
  return (
    <g
      className={
        landing
          ? "transition duration-300 ease-out starting:-translate-y-4 starting:opacity-0"
          : undefined
      }
      style={landing ? { transitionDelay: `${index * 18}ms` } : undefined}
    >
      <g transform={`translate(${(seed % 3) * 0.5} 0)`}>
        <rect fill={chip.body} height={CHIP_HEIGHT - 0.7} rx={1.4} width={CHIP_WIDTH - 1} />
        {[0, 1, 2].map((s) => (
          <rect
            fill={chip.spot}
            height={CHIP_HEIGHT - 0.7}
            key={s}
            width={4.5}
            x={2 + ((s * 11 + seed) % 27)}
          />
        ))}
        <rect fill="#fff" height={0.8} opacity={0.28} rx={0.4} width={CHIP_WIDTH - 3} x={1} />
      </g>
    </g>
  );
}

/** Chips seen from the side, one column per colour, so an amount is readable at a glance. */
export function ChipStack({
  chips,
  className,
  minColumns = 0,
  minHeight = 0,
}: {
  chips: ChipCount[];
  className?: string;
  /** Room to leave, in chips, so that chips stay the same size as the amount changes. */
  minColumns?: number;
  minHeight?: number;
}) {
  // Tall columns split, the way people really stack chips.
  const columns = chips.flatMap(({ chip, count }) => {
    const shown = Math.min(count, MAX_COLUMN * 2);
    return shown > MAX_COLUMN
      ? [
          { chip, count: MAX_COLUMN },
          { chip, count: shown - MAX_COLUMN },
        ]
      : [{ chip, count: shown }];
  });
  if (columns.length === 0) return null;
  const height = Math.max(minHeight, ...columns.map((c) => c.count)) * CHIP_HEIGHT + 1;
  const width = columns.length * (CHIP_WIDTH + 3) - 3;
  const viewWidth = Math.max(width, minColumns * (CHIP_WIDTH + 3) - 3);
  return (
    <svg
      aria-hidden
      className={className}
      height={height}
      preserveAspectRatio="xMidYMax meet"
      viewBox={`${(width - viewWidth) / 2} 0 ${viewWidth} ${height}`}
      width={viewWidth}
    >
      {columns.map(({ chip, count }, column) => (
        // oxlint-disable-next-line react/no-array-index-key -- columns have no identity
        <g key={column} transform={`translate(${column * (CHIP_WIDTH + 3)} 0)`}>
          {Array.from({ length: count }, (_, i) => {
            const y = height - (i + 1) * CHIP_HEIGHT;
            return (
              // oxlint-disable-next-line react/no-array-index-key -- position is identity here
              <g key={i} transform={`translate(0 ${y})`}>
                <SideChip chip={chip} column={column} index={i} />
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

/** A chip seen from above. */
export function ChipFace({ chip, className }: { chip: Chip; className?: string }) {
  const label = chip.value >= 1000 ? `${chip.value / 1000}K` : formatChips(chip.value);
  return (
    <svg aria-hidden className={className} viewBox="0 0 64 64">
      <circle cx={32} cy={32} fill={chip.body} r={31} />
      <circle
        cx={32}
        cy={32}
        fill="none"
        r={26.5}
        stroke={chip.spot}
        strokeDasharray="9.25 18.5"
        strokeDashoffset={4.6}
        strokeWidth={9}
      />
      <circle cx={32} cy={32} fill={chip.body} r={19.5} stroke={chip.spot} strokeOpacity={0.55} />
      <text
        className="display"
        dominantBaseline="central"
        fill={chip.ink}
        fontSize={label.length > 2 ? 14 : 18}
        textAnchor="middle"
        x={32}
        y={32.5}
      >
        {label}
      </text>
    </svg>
  );
}
