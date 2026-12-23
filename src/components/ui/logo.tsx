export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 text-xl display ${className}`}>
      <svg aria-hidden className="size-6" viewBox="0 0 64 64">
        <circle cx={32} cy={32} fill="var(--color-heart)" r={31} />
        <circle
          cx={32}
          cy={32}
          fill="none"
          r={26.5}
          stroke="var(--color-fg)"
          strokeDasharray="9.25 18.5"
          strokeDashoffset={4.6}
          strokeWidth={9}
        />
        <circle cx={32} cy={32} fill="var(--color-fg)" r={14} />
      </svg>
      Chip
    </span>
  );
}
