"use client";
import type { SearchAdapter, WorkspacePreferencesAdapter } from "@/ui/workspace/contracts";
import type {
  FocusPulse,
  FocusSummaryView,
  WorkspaceInsightsView,
  WorkspaceSuggestionView,
} from "@/shared/workspace";
import { workspacePreferencesSchema } from "@/shared/workspace";
import { api, apiRequest } from "./client";
import { invalidate, setQueryData } from "@/ui/data/query";

export const WORKSPACE_PREFERENCES_KEY = "workspace-preferences:v1";
export const searchAdapter: SearchAdapter = (q, { signal }) =>
  apiRequest("GET", "/api/search", { query: { q, limit: 20 }, signal });
export const workspacePreferencesAdapter: WorkspacePreferencesAdapter = {
  load: async () => workspacePreferencesSchema.parse(await api.get("/api/workspace/preferences")),
  save: async (input) => {
    const saved = workspacePreferencesSchema.parse(
      await api.put("/api/workspace/preferences", workspacePreferencesSchema.parse(input)),
    );
    setQueryData(WORKSPACE_PREFERENCES_KEY, () => saved);
    await invalidate("workspace-insights:", "workspace-policy:");
    return saved;
  },
};
export const startFocusSession = (sessionId: string, taskId: string) =>
  api.post<FocusSummaryView>("/api/workspace/focus", { sessionId, taskId });
export const pulseFocusSession = (sessionId: string, pulse: FocusPulse) =>
  api.post<FocusSummaryView>(`/api/workspace/focus/${encodeURIComponent(sessionId)}`, pulse);
export const deleteFocusHistory = async () => {
  await api.delete("/api/workspace/focus");
  await invalidate("workspace-insights:");
};
export const getWorkspaceInsights = () => api.get<WorkspaceInsightsView>("/api/workspace/insights");
export const setWorkspacePresence = (presence: { focusing: boolean; writing: boolean }) =>
  api.post<void>("/api/workspace/presence", presence);
export const requestWorkspaceSuggestion = (input: {
  clientRequestId: string;
  focusing: boolean;
  writing: boolean;
}) => api.post<WorkspaceSuggestionView>("/api/workspace/suggestions", input);
