/** Marks someone who is in for this street. Size follows the text beside it. */
export function InMark() {
  return (
    <>
      <svg aria-hidden className="size-[0.8em] shrink-0" fill="none" viewBox="0 0 12 12">
        <path
          d="M2 6.5 4.8 9.2 10 3.2"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth={2}
        />
      </svg>
      <span className="sr-only">In</span>
    </>
  );
}

export function DealerMark() {
  return (
    <span className="grid size-[1.25em] shrink-0 place-items-center rounded-full bg-fg font-bold text-ground">
      <span aria-hidden className="text-[0.75em] leading-none">
        D
      </span>
      <span className="sr-only">Dealer</span>
    </span>
  );
}
