/** FlowZone presentation freeze v1. Canonical wire data remains in shared/views.
 * No renderer may fetch, mutate, or receive private writing/profile/chat content.
 */
import type { ReactNode } from "react";
import type { SearchResultView, TaskView } from "@/shared/views";
import type { ConsentSwitch } from "@/shared/consent";

export type ExperiencePreset = "quiet" | "balanced" | "expressive";
export type CompanionForm = "water-spirit" | "otter" | "lantern";
export interface WorkspacePreferences {
  version: 1;
  preset: ExperiencePreset;
  environment: "woodland" | "moonlit";
  theme: "system" | "light" | "dark";
  lightMode: "auto" | "day" | "night";
  sceneEnabled: boolean;
  intensity: "still" | "subtle" | "rich";
  progressionEnabled: boolean;
  focusCollectionEnabled: boolean;
  companion: { form: CompanionForm; visible: boolean; decorativeOnly: boolean };
  proactivity: "off" | "on-request" | "occasional" | "contextual";
  autonomy: "standard" | "approval-first";
}
/** Account defaults never grant AI consent. Device audio always starts muted. */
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
export interface DevicePresentationPreferences {
  quality: "still" | "low" | "balanced" | "expressive";
  motion: "system" | "less";
  audioEnabled: boolean;
  volume: number; // 0..1; user gesture required, zero survives environment changes
}
export interface WorldSnapshot {
  tasks: ReadonlyArray<Pick<TaskView, "id" | "title" | "status" | "position" | "projectId">>;
  selectedTaskId: string | null;
  progress: number; // clamped 0..1, chosen plan only; never a productivity score
  environment: WorkspacePreferences["environment"];
  theme: "light" | "dark";
  light: "day" | "night";
  motion: "still" | "subtle" | "rich"; // OS reduce wins
  quality: DevicePresentationPreferences["quality"];
  companion: { form: CompanionForm; visible: boolean; cosmeticIds: readonly string[] };
}
export type WorldIntent =
  | { type: "inspectTask"; taskId: string }
  | { type: "focusTask"; taskId: string }
  | { type: "completeTask"; taskId: string }
  | { type: "selectProject"; projectId: string }
  | { type: "resetView" }
  | { type: "setImmersed"; immersed: boolean };
export interface WorldSurfaceProps {
  snapshot: WorldSnapshot;
  onIntent: (intent: WorldIntent) => void;
  fallback: ReactNode;
}
export interface WorkspaceFrameProps {
  scene?: ReactNode;
  children: ReactNode;
  supporting?: ReactNode;
  sceneLabel?: string;
  writing?: boolean;
}
export type TaskCommand =
  | { type: "complete"; taskId: string; occurrenceDate?: string }
  | { type: "reopen"; taskId: string }
  | { type: "reorder"; taskId: string; direction: "up" | "down" }
  | { type: "removeFromPlan"; taskId: string };
export type CommandResult =
  | { status: "applied"; message: string; undo?: () => Promise<void> }
  | { status: "busy" }
  | { status: "error"; message: string };
export type RunTaskCommand = (command: TaskCommand) => Promise<CommandResult>;
export interface FocusSession {
  id: string;
  taskId: string;
  activeElapsedMs: number;
  startedAt: string;
  pausedAt: string | null;
  endedAt: string | null;
  intention: string | null;
  state: "active" | "paused" | "needs-resume" | "ended";
}
export interface CompanionAnchorProps {
  form: CompanionForm;
  position: "bank" | "toolbar";
  proposalId?: string;
  onOpen: () => void;
  onDismiss: () => void;
}
export interface SuggestionPolicy {
  consent: Record<ConsentSwitch, boolean>;
  proactivity: WorkspacePreferences["proactivity"];
  autonomy: WorkspacePreferences["autonomy"];
  focusing: boolean;
  writing: boolean;
  quietHours: boolean;
  dismissedProposalIds: readonly string[];
  suggestionsToday: number;
}
/** Intent only. Mission 02 validates ownership, eligibility and deduplication server-side. */
export type ProgressEvent = {
  dedupKey: string;
  localDate: string;
  occurredAt: string;
} & (
  | { type: "task-completed"; taskId: string; source: "manual" }
  | { type: "focus-recorded"; sessionId: string; activeElapsedMs: number }
);
export type SearchAdapter = (
  query: string,
  options: { signal: AbortSignal },
) => Promise<SearchResultView>;
export interface WorkspacePreferencesAdapter {
  load: () => Promise<WorkspacePreferences>;
  save: (preferences: WorkspacePreferences) => Promise<WorkspacePreferences>;
}
