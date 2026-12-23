import { useEffect, useEffectEvent } from "react";

/** Runs a handler per key, except while typing or in a dialog. */
export function useHotkeys(keys: Record<string, (() => void) | undefined>) {
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const target = event.target as HTMLElement;
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    if (target.closest("input, textarea, [role=dialog]")) return;
    // Enter on a focused button or link already means "press this one".
    if (event.key === "Enter" && target.closest("button, a")) return;
    const run = keys[event.key.toLowerCase()];
    if (!run) return;
    event.preventDefault();
    run();
  });
  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
