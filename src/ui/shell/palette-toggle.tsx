"use client";

/** Switches this device between the two colour palettes, from the top bar on every screen. */
import { useEffect, useSyncExternalStore } from "react";
import { DEFAULT_PREFS, readPrefs, subscribePrefs, writePrefs } from "@/ui/a11y/prefs";
import { IconMoon, IconSun } from "@/ui/icons";
import { IconButton } from "@/ui/primitives";

/** The browser's own bar follows the page, so these match --paper in globals.css. */
const BAR_COLOR = { dusk: "#2d2259", daylight: "#e4f2fc" } as const;

export function PaletteToggle() {
  const prefs = useSyncExternalStore(subscribePrefs, readPrefs, () => DEFAULT_PREFS);
  const next = prefs.palette === "daylight" ? "dusk" : "daylight";

  useEffect(() => {
    for (const meta of document.querySelectorAll('meta[name="theme-color"]'))
      meta.setAttribute("content", BAR_COLOR[prefs.palette]);
  }, [prefs.palette]);

  const Icon = next === "daylight" ? IconSun : IconMoon;
  return (
    <IconButton
      label={next === "daylight" ? "Daylight colors" : "Dusk colors"}
      onClick={() => writePrefs({ ...prefs, palette: next })}
      data-testid="palette-toggle"
    >
      <Icon />
    </IconButton>
  );
}
