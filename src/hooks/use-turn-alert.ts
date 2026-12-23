import { useEffect } from "react";

/** Buzzes the phone and changes the page title when the table is waiting for you. */
export function useTurnAlert(myMove: boolean) {
  useEffect(() => {
    if (!myMove) return;
    const { title } = document;
    document.title = "Your move";
    // Not on iOS, and refused before the first tap. Both are fine.
    navigator.vibrate?.(60);
    return () => {
      document.title = title;
    };
  }, [myMove]);
}
