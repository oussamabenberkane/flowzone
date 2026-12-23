import { date, integer, jsonb, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { userOwnedTable } from "../user-owned-table";
import type { WorkspacePreferences } from "../../../shared/workspace";

export const workspacePreferences = userOwnedTable(
  "workspace_preferences",
  {
    preferences: jsonb("preferences").$type<WorkspacePreferences>().notNull(),
    focusStartedAt: timestamp("focus_started_at", { withTimezone: true }),
    focusUntil: timestamp("focus_until", { withTimezone: true }),
    writingUntil: timestamp("writing_until", { withTimezone: true }),
    /** When the person last switched river progress on or off. Null means they never chose. */
    progressChosenAt: timestamp("progress_chosen_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("workspace_preferences_owner_uq").on(t.userId)],
);

/** One immutable consumption marker per task/occurrence, including completions while opted out. */
export const workspaceCompletionEvents = userOwnedTable(
  "workspace_completion_events",
  {
    eventKey: text("event_key").notNull(),
  },
  (t) => [uniqueIndex("workspace_completion_events_owner_key_uq").on(t.userId, t.eventKey)],
);

export const habitatCredits = userOwnedTable(
  "habitat_credits",
  {
    day: date("day").notNull(),
    source: text("source", { enum: ["task", "focus", "quit"] }).notNull(),
    eventKey: text("event_key").notNull(),
    /** Experience gathered on this local day. Days from before levels existed count as 10. */
    xp: integer("xp").notNull().default(10),
  },
  (t) => [
    uniqueIndex("habitat_credits_owner_day_uq").on(t.userId, t.day),
    uniqueIndex("habitat_credits_owner_event_uq").on(t.userId, t.eventKey),
  ],
);

export const focusSessions = userOwnedTable(
  "focus_sessions",
  {
    sessionId: text("session_id").notNull(),
    taskId: text("task_id").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    state: text("state", { enum: ["active", "paused", "ended"] }).notNull(),
    activeMs: integer("active_ms").notNull().default(0),
    day: date("day").notNull(),
    dayActiveMs: integer("day_active_ms").notNull().default(0),
    sequence: integer("sequence").notNull().default(0),
  },
  (t) => [uniqueIndex("focus_sessions_owner_session_uq").on(t.userId, t.sessionId)],
);

export const workspaceSuggestionLog = userOwnedTable(
  "workspace_suggestion_log",
  {
    day: date("day").notNull(),
    slot: integer("slot").notNull(),
    taskId: text("task_id").notNull(),
  },
  (t) => [uniqueIndex("workspace_suggestion_log_owner_slot_uq").on(t.userId, t.day, t.slot)],
);
