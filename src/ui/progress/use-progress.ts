"use client";
import {
  getWorkspaceInsights,
  WORKSPACE_PREFERENCES_KEY,
  workspacePreferencesAdapter,
} from "@/ui/api/workspace";
import { useQuery } from "@/ui/data/query";

/** Level, experience and finds. `enabled` is false until the person's choice is known. */
export function useProgress() {
  const preferences = useQuery(WORKSPACE_PREFERENCES_KEY, workspacePreferencesAdapter.load);
  const enabled = preferences.data?.progressionEnabled === true;
  const insights = useQuery(enabled ? "workspace-insights:v1" : null, getWorkspaceInsights);
  return {
    enabled,
    preferences: preferences.data,
    progress: enabled ? insights.data?.progress : undefined,
    finds: enabled ? (insights.data?.cosmeticIds ?? []) : [],
    quitFreeDays: enabled ? (insights.data?.quitFreeDays ?? null) : null,
    failed: enabled && !insights.data && insights.status === "error",
    refresh: insights.refresh,
  };
}
