"use client";
import { useMemo, useSyncExternalStore } from "react";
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
