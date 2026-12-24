"use client";
import { useMemo, useSyncExternalStore } from "react";
import { getSettings } from "@/ui/api/resources";
import { WORKSPACE_PREFERENCES_KEY, workspacePreferencesAdapter } from "@/ui/api/workspace";
import { useQuery } from "@/ui/data/query";
import { useNightChoice } from "@/ui/water/water-state";
import type { WorkspacePreferences } from "@/ui/workspace/contracts";
import { worldLight } from "./world-policy";
function subscribe(listener: () => void) {
  const timer = window.setInterval(listener, 60_000);
  return () => clearInterval(timer);
}
const minute = () => Math.floor(Date.now() / 60_000);
/** Account timezone only; no location lookup, and no change to semantic UI colors. */
export function useWorldLight(mode: WorkspacePreferences["lightMode"], timeZone: string) {
  const current = useSyncExternalStore(subscribe, minute, () => 0);
  return useMemo(
    () => worldLight(mode, timeZone, new Date(current * 60_000)),
    [mode, timeZone, current],
  );
}

/** Day or night on the river: what the person last tapped on the sun, otherwise their hour. */
export function useLight(): "day" | "night" {
  const preferences = useQuery(WORKSPACE_PREFERENCES_KEY, workspacePreferencesAdapter.load).data;
  const settings = useQuery("settings", getSettings).data;
  const hour = useWorldLight(preferences?.lightMode ?? "auto", settings?.timeZone ?? "UTC");
  const choice = useNightChoice();
  return choice === null ? hour : choice ? "night" : "day";
}
