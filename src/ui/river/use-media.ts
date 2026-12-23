"use client";
import { useCallback, useSyncExternalStore } from "react";

/** Follows a media query. The server and the first paint use `initial`. */
export function useMedia(query: string, initial = false): boolean {
  const subscribe = useCallback(
    (listener: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", listener);
      return () => media.removeEventListener("change", listener);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => initial,
  );
}
