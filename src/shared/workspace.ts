import { z } from "zod";
import { AI_CONFIRMATION_THRESHOLD } from "./ai";
import type { SuggestionReason } from "./views";

/** Additive wire contract v1. No device audio/quality settings or AI consents. */
export const workspacePreferencesSchema = z
  .object({
    version: z.literal(1),
    preset: z.enum(["quiet", "balanced", "expressive"]),
    environment: z.enum(["woodland", "moonlit"]),
    theme: z.enum(["system", "light", "dark"]),
    lightMode: z.enum(["auto", "day", "night"]),
    sceneEnabled: z.boolean(),
    intensity: z.enum(["still", "subtle", "rich"]),
    progressionEnabled: z.boolean(),
    focusCollectionEnabled: z.boolean(),
    companion: z
      .object({
        form: z.enum(["water-spirit", "otter", "lantern"]),
        visible: z.boolean(),
        decorativeOnly: z.boolean(),
      })
      .strict(),
    proactivity: z.enum(["off", "on-request", "occasional", "contextual"]),
    autonomy: z.enum(["standard", "approval-first"]),
  })
  .strict();
export type WorkspacePreferences = z.infer<typeof workspacePreferencesSchema>;
export const DEFAULT_WORKSPACE_PREFERENCES: Readonly<WorkspacePreferences> = {
  version: 1,
  preset: "quiet",
  environment: "woodland",
  theme: "dark",
  lightMode: "auto",
  sceneEnabled: true,
  intensity: "still",
  progressionEnabled: true,
  focusCollectionEnabled: false,
  companion: { form: "water-spirit", visible: false, decorativeOnly: false },
  proactivity: "off",
  autonomy: "standard",
};

export const FOCUS_HEARTBEAT_MAX_MS = 30_000;
export const FOCUS_IDLE_RESUME_MS = 5 * 60_000;
export const FOCUS_CREDIT_MS = 5 * 60_000;
export const focusStartSchema = z.object({ sessionId: z.uuid(), taskId: z.uuid() }).strict();
export const focusPulseSchema = z
  .object({
    sequence: z.number().int().min(1).max(1_000_000),
    action: z.enum(["pulse", "pause", "resume", "end"]),
    visible: z.boolean(),
    activeElapsedMs: z.number().int().min(0).max(FOCUS_HEARTBEAT_MAX_MS),
  })
  .strict();
export type FocusPulse = z.infer<typeof focusPulseSchema>;
export interface FocusSummaryView {
  version: 1;
  sessionId: string;
  taskId: string;
  startedAt: string;
  endedAt: string | null;
  state: "active" | "paused" | "ended";
  activeElapsedMs: number;
  sequence: number;
}
export interface WorkspaceInsightsView {
  version: 1;
  coverage: {
    focusCollectionEnabled: boolean;
    focusStartedAt: string | null;
    historyComplete: false;
    explanation: string;
  };
  activeDays: Array<{ date: string; source: "task" | "focus" | "quit"; xp: number }>;
  focus: FocusSummaryView[];
  cosmeticIds: import("./river-finds").RiverFindId[];
  progress: import("./progress").ProgressSummary;
  /** The most free days any quitting plan reached. Null when quitting support is not in use. */
  quitFreeDays: number | null;
  today: string;
}
/** No client award endpoint exists. These are exported evidence labels only. */
export const progressEventSchema = z.discriminatedUnion("type", [
  z
    .object({
      type: z.literal("task-completed"),
      dedupKey: z.string(),
      localDate: z.string(),
      occurredAt: z.iso.datetime(),
      taskId: z.uuid(),
      source: z.literal("manual"),
    })
    .strict(),
  z
    .object({
      type: z.literal("focus-recorded"),
      dedupKey: z.string(),
      localDate: z.string(),
      occurredAt: z.iso.datetime(),
      sessionId: z.uuid(),
      activeElapsedMs: z.number().int().min(FOCUS_CREDIT_MS),
    })
    .strict(),
]);
export const workspacePresenceSchema = z
  .object({ focusing: z.boolean(), writing: z.boolean() })
  .strict();
export const suggestionRequestSchema = z
  .object({ clientRequestId: z.uuid(), focusing: z.boolean(), writing: z.boolean() })
  .strict();
export interface WorkspaceSuggestionView {
  version: 1;
  reason: string | null;
  suggestion: { id: string; taskId: string; title: string; reasons: SuggestionReason[] } | null;
}

/** Only a foreground interval with uninterrupted server heartbeats can count. */
export function acceptedFocusMs(
  input: FocusPulse,
  elapsed: number,
  wasActive: boolean,
  sameDay: boolean,
): number {
  if (
    !wasActive ||
    !sameDay ||
    !input.visible ||
    input.action === "resume" ||
    elapsed < 0 ||
    elapsed > FOCUS_HEARTBEAT_MAX_MS
  )
    return 0;
  return Math.min(input.activeElapsedMs, Math.floor(elapsed));
}
export function actionNeedsApproval(
  alwaysConfirm: boolean,
  affected: number,
  autonomy: WorkspacePreferences["autonomy"],
): boolean {
  return alwaysConfirm || affected > AI_CONFIRMATION_THRESHOLD || autonomy === "approval-first";
}
