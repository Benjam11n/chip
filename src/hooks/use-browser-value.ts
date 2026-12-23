import { useSyncExternalStore } from "react";

const never = () => () => {};

/** Reads something only the browser knows without breaking server rendering. */
export const useBrowserValue = (read: () => string) => useSyncExternalStore(never, read, () => "");

export const useTableUrl = (code: string) => useBrowserValue(() => `${location.origin}/t/${code}`);
