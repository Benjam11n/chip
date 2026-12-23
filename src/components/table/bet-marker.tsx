import type { RoundStatus } from "~/engine/hand.ts";
import { toFewestChips } from "~/lib/chips.ts";
import { formatShort } from "~/lib/format.ts";

function Label({ text, className }: { text: string; className?: string }) {
  return (
    <text
      className={`display ${className ?? ""}`}
      dominantBaseline="central"
      fontSize={text.length > 3 ? 15 : 20}
      textAnchor="middle"
      x={32}
      y={32.5}
    >
      {text}
    </text>
  );
}

/** A bet as one chip: its colour is the largest chip in the bet. */
function BetChip({ bet }: { bet: number }) {
  const chip = toFewestChips(bet)[0]?.chip;
  if (!chip) return null;
  return (
    <g
      className="transition duration-300 ease-out starting:-translate-y-3 starting:opacity-0"
      key={bet}
    >
      <circle cx={32} cy={32} fill={chip.body} r={31} />
      <circle
        cx={32}
        cy={32}
        fill="none"
        pathLength={96}
        r={28}
        stroke={chip.spot}
        strokeDasharray="5 11"
        strokeDashoffset={2.5}
        strokeWidth={6}
      />
      <circle
        cx={32}
        cy={32}
        fill="none"
        r={23.5}
        stroke={chip.spot}
        strokeOpacity={0.45}
        strokeWidth={1.5}
      />
      <g fill={chip.ink}>
        <Label text={formatShort(bet)} />
      </g>
    </g>
  );
}

/** Where someone is this round: an empty ring until they act, then their chip or a tick. */
export function BetMarker({ status, bet }: { status: RoundStatus; bet: number }) {
  return (
    <svg aria-hidden className="size-full overflow-visible" viewBox="0 0 64 64">
      {status === "waiting" ? (
        <>
          <circle
            className="stroke-dim"
            cx={32}
            cy={32}
            fill="none"
            pathLength={96}
            r={30}
            strokeDasharray="2.4 1.6"
            strokeWidth={2.5}
          />
          {bet > 0 && <Label className="fill-dim" text={formatShort(bet)} />}
        </>
      ) : status === "in" && bet > 0 ? (
        <BetChip bet={bet} />
      ) : (
        <>
          <circle className="fill-rise" cx={32} cy={32} r={31} />
          {status === "folded" ? (
            <Label className="fill-dim" text="Fold" />
          ) : (
            <path
              className="stroke-fg"
              d="M22 33 29 40 42 25"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={4}
            />
          )}
        </>
      )}
    </svg>
  );
}
