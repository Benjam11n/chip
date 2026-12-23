import type { ReactNode } from "react";

export const inputClass =
  "h-12 w-full min-w-0 rounded-2xl bg-well px-4 text-base text-fg ring-1 ring-inset ring-line transition placeholder:text-dim/60 focus:outline-none focus:ring-2 focus:ring-fg";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-2 block text-sm text-pretty text-dim">{hint}</span>}
    </label>
  );
}
