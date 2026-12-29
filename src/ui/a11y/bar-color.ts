"use client";

import { useEffect, useSyncExternalStore } from "react";
import { DEFAULT_PREFS, readPrefs, subscribePrefs } from "./prefs";

/** The browser's own bar follows the page, so these match --paper in globals.css. */
const BAR_COLOR = { dusk: "#2d2259", daylight: "#e4f2fc" } as const;

export function useBarColor() {
  const { palette } = useSyncExternalStore(subscribePrefs, readPrefs, () => DEFAULT_PREFS);
  useEffect(() => {
    for (const meta of document.querySelectorAll('meta[name="theme-color"]'))
      meta.setAttribute("content", BAR_COLOR[palette]);
  }, [palette]);
}
