import {
  DEFAULT_WORKSPACE_PREFERENCES,
  workspacePreferencesSchema,
  type WorkspaceInsightsView,
} from "./workspace";

/** Public synthetic fixtures for owners 03/04/06. No production identifiers/content. */
export const quietWorkspaceFixture = workspacePreferencesSchema.parse(
  DEFAULT_WORKSPACE_PREFERENCES,
);
export const expressiveWorkspaceFixture = workspacePreferencesSchema.parse({
  ...DEFAULT_WORKSPACE_PREFERENCES,
  preset: "expressive",
  environment: "moonlit",
  intensity: "rich",
  // Previewing a preset never enables collection or any AI consent.
  companion: { form: "lantern", visible: true, decorativeOnly: true },
});
export const emptyWorkspaceInsightsFixture: WorkspaceInsightsView = {
  version: 1,
  coverage: {
    focusCollectionEnabled: false,
    focusStartedAt: null,
    historyComplete: false,
    explanation: "Focus history begins only when you choose to record it.",
  },
  activeDays: [],
  focus: [],
  cosmeticIds: [],
  quitFreeDays: null,
  progress: {
    totalXp: 0,
    todayXp: 0,
    level: 1,
    levelStartXp: 0,
    nextLevelXp: 60,
    activeDayCount: 0,
    earnedToday: false,
  },
  today: "2026-01-01",
};
