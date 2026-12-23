import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { userOwnedTable } from "../user-owned-table";
import { MOMENT_KINDS, QUIT_TYPES } from "../../../shared/quit-options";

/**
 * Quitting support. Contract: docs/contracts/quitting.md.
 *
 * This is sensitive health data. It is scoped to the account like everything else, exported and
 * deleted by the "quitting" lifecycle handler, and never read for the AI unless `ai_sharing` is on.
 */

/** One habit someone is quitting or cutting down. Several can be active at once. */
export const quitPlans = userOwnedTable(
  "quit_plans",
  {
    type: text("type", { enum: QUIT_TYPES }).notNull(),
    /** What the person calls it. Shown only inside the app unless they opt in for reminders. */
    label: text("label").notNull(),
    goal: text("goal", { enum: ["quit", "reduce"] }).notNull(),
    limitAmount: doublePrecision("limit_amount"),
    limitUnit: text("limit_unit"),
    limitPeriod: text("limit_period", { enum: ["day", "week"] }),
    /** What was usual before, per limit period. Only used to work out money and time regained. */
    usualAmount: doublePrecision("usual_amount"),
    reasons: text("reasons").notNull().default(""),
    startDate: date("start_date", { mode: "string" }).notNull(),
    /** Free days the person already had when they made the plan. */
    carriedDays: integer("carried_days").notNull().default(0),
    weeklySpendCents: integer("weekly_spend_cents"),
    currency: text("currency"),
    weeklyMinutes: integer("weekly_minutes"),
    status: text("status", { enum: ["active", "paused"] })
      .notNull()
      .default("active"),
  },
  (t) => [index("quit_plans_user_status_idx").on(t.userId, t.status)],
);

/**
 * One finished day of one plan, once the person has answered for it. A row can go from not counted
 * to counted, never the other way, so the total of free days only goes up.
 */
export const quitDays = userOwnedTable(
  "quit_days",
  {
    planId: uuid("plan_id")
      .notNull()
      .references(() => quitPlans.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    counted: boolean("counted").notNull(),
    amount: doublePrecision("amount"),
    /** Fixed when the day is answered, so editing the plan later never lowers a total. */
    savedCents: doublePrecision("saved_cents"),
    savedMinutes: doublePrecision("saved_minutes"),
  },
  (t) => [uniqueIndex("quit_days_user_plan_day_uq").on(t.userId, t.planId, t.day)],
);

/** An urge that was ridden out, a slip, or (when cutting down) something added to the tally. */
export const quitMoments = userOwnedTable(
  "quit_moments",
  {
    planId: uuid("plan_id")
      .notNull()
      .references(() => quitPlans.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: MOMENT_KINDS }).notNull(),
    day: date("day", { mode: "string" }).notNull(),
    /** Null when the person logged it for an earlier day and the time is not known. */
    occurredAt: timestamp("occurred_at", { withTimezone: true }),
    strength: integer("strength"),
    trigger: text("trigger"),
    helped: text("helped"),
    amount: doublePrecision("amount"),
    note: text("note"),
    outcome: text("outcome", { enum: ["passed", "open"] }),
  },
  (t) => [index("quit_moments_user_plan_day_idx").on(t.userId, t.planId, t.day)],
);

/** One row per person: privacy choices, the reminder, urgent help and the trusted contact. */
export const quitSettings = userOwnedTable(
  "quit_settings",
  {
    country: text("country"),
    contactName: text("contact_name"),
    contactPhone: text("contact_phone"),
    /** Off until the person switches it on. Off: nothing about quitting is read for the AI. */
    aiSharing: boolean("ai_sharing").notNull().default(false),
    reminderEnabled: boolean("reminder_enabled").notNull().default(false),
    reminderTime: text("reminder_time").notNull().default("09:00"),
    /** Off: the reminder says nothing about quitting. On: it may name the plan. */
    reminderDetail: boolean("reminder_detail").notNull().default(false),
    showOnToday: boolean("show_on_today").notNull().default(true),
    /** The most free days any plan reached. Kept if a plan is deleted, so finds always stay. */
    bestFreeDays: integer("best_free_days").notNull().default(0),
  },
  (t) => [uniqueIndex("quit_settings_owner_uq").on(t.userId)],
);
