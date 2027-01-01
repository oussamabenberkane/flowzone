/**
 * Quitting support: request schemas, response shapes and the rules, shared by the server and the
 * interface. Pure. Contract: docs/contracts/quitting.md.
 *
 * The rule everything here follows: a total only ever goes up. A slip is written down, that day is
 * simply not added, and nothing that was counted is taken away.
 */
import { z } from "zod";
import { addDays, isCalendarDate, isTimeOfDay, toDayNumber, weekdayOf } from "./calendar";
import { idempotentCreate } from "./idempotency";
import {
  HELPED_KEYS,
  MOMENT_KINDS,
  QUIT_TYPES,
  TRIGGER_KEYS,
  type Helped,
  type MomentKind,
  type QuitType,
  type Trigger,
} from "./quit-options";

export const QUIT_MAX_PLANS = 20;
/** How many finished days back a check-in is still offered. */
export const QUIT_CATCH_UP_DAYS = 7;
export const QUIT_MILESTONES = [1, 3, 7, 14, 30, 60, 90, 180, 365] as const;
/** Patterns are only shown once there is enough to say something. */
export const QUIT_PATTERN_MIN = 3;

/* ----- Requests ----- */

const day = z
  .string()
  .refine(isCalendarDate, { message: "Use a real date in the form YYYY-MM-DD." });
const amount = z
  .number({ message: "Use a number." })
  .min(0, { message: "Use zero or more." })
  .max(100_000, { message: "That number is too large." });
const currency = z.string().regex(/^[A-Z]{3}$/, { message: "Choose a currency." });

const planFields = {
  label: z
    .string()
    .trim()
    .min(1, { message: "Give it a name." })
    .max(60, { message: "Keep the name under 60 characters." }),
  limitAmount: amount.nullable(),
  limitUnit: z
    .string()
    .trim()
    .min(1, { message: "Say what you are counting." })
    .max(24, { message: "Keep this under 24 characters." })
    .nullable(),
  limitPeriod: z.enum(["day", "week"]).nullable(),
  usualAmount: amount.nullable(),
  reasons: z.string().trim().max(2000, { message: "Keep your reasons under 2000 characters." }),
  startDate: day,
  weeklySpendCents: z.number().int().min(0).max(100_000_000).nullable(),
  currency: currency.nullable(),
  weeklyMinutes: z
    .number()
    .int()
    .min(0)
    .max(7 * 24 * 60, { message: "A week has 168 hours." })
    .nullable(),
};

export const createQuitPlanSchema = z
  .object({
    ...planFields,
    type: z.enum(QUIT_TYPES),
    goal: z.enum(["quit", "reduce"]),
    limitAmount: planFields.limitAmount.default(null),
    limitUnit: planFields.limitUnit.default(null),
    limitPeriod: planFields.limitPeriod.default(null),
    usualAmount: planFields.usualAmount.default(null),
    reasons: planFields.reasons.default(""),
    startDate: day.optional(),
    carriedDays: z.number().int().min(0).max(36_500).default(0),
    weeklySpendCents: planFields.weeklySpendCents.default(null),
    currency: planFields.currency.default(null),
    weeklyMinutes: planFields.weeklyMinutes.default(null),
    ...idempotentCreate,
  })
  .strict();

/** The type and the goal stay as they are. Switching between them is a new plan. */
export const updateQuitPlanSchema = z
  .object({ ...planFields, status: z.enum(["active", "paused"]) })
  .partial()
  .strict();

/**
 * Answers for one finished day. Quitting: the day was free (a day that was not is a slip, written
 * down as a moment). Cutting down: `amount` says how much, and the limit decides.
 */
export const quitCheckInSchema = z.object({ day, amount: amount.optional() }).strict();

export const quitMomentSchema = z
  .object({
    kind: z.enum(MOMENT_KINDS),
    /** Defaults to today. A slip can be written down for an earlier day too. */
    day: day.optional(),
    strength: z.number().int().min(1).max(5).optional(),
    trigger: z.enum(TRIGGER_KEYS).optional(),
    helped: z.enum(HELPED_KEYS).optional(),
    amount: amount.optional(),
    note: z.string().trim().max(1000, { message: "Keep this under 1000 characters." }).optional(),
    outcome: z.enum(["passed", "open"]).optional(),
    ...idempotentCreate,
  })
  .strict();

/** What helped, added to an urge that is already written down. */
export const quitMomentPatchSchema = z.object({ helped: z.enum(HELPED_KEYS) }).strict();

export const quitSettingsSchema = z
  .object({
    country: z
      .string()
      .regex(/^[A-Z]{2}$/)
      .nullable(),
    contactName: z.string().trim().max(60).nullable(),
    contactPhone: z
      .string()
      .trim()
      .max(30)
      .regex(/^\+?[\d\s().-]{3,}$/, { message: "Use digits, spaces and + only." })
      .nullable(),
    aiSharing: z.boolean(),
    reminderEnabled: z.boolean(),
    reminderTime: z
      .string()
      .refine(isTimeOfDay, { message: "Use a time in the form HH:MM (24-hour)." }),
    reminderDetail: z.boolean(),
    showOnToday: z.boolean(),
  })
  .partial()
  .strict();

export type CreateQuitPlanInput = z.input<typeof createQuitPlanSchema>;
export type UpdateQuitPlanInput = z.infer<typeof updateQuitPlanSchema>;
export type QuitCheckInInput = z.infer<typeof quitCheckInSchema>;
export type QuitMomentInput = z.infer<typeof quitMomentSchema>;
export type QuitMomentPatch = z.infer<typeof quitMomentPatchSchema>;
export type UpdateQuitSettingsInput = z.infer<typeof quitSettingsSchema>;

/* ----- Responses ----- */

export interface QuitPlanView {
  id: string;
  type: QuitType;
  label: string;
  goal: "quit" | "reduce";
  limitAmount: number | null;
  limitUnit: string | null;
  limitPeriod: "day" | "week" | null;
  usualAmount: number | null;
  reasons: string;
  startDate: string;
  weeklySpendCents: number | null;
  currency: string | null;
  /** True once money has been added up, because the total is in this currency. */
  currencyLocked: boolean;
  weeklyMinutes: number | null;
  status: "active" | "paused";
  /** Free days so far, or days within the limit. Only goes up. */
  freeDays: number;
  savedCents: number;
  savedMinutes: number;
  urgesPassed: number;
  /** Finished days still waiting for an answer, oldest first. */
  openDays: string[];
  /** Cutting down: what is on the tally for today, and for this week including today. */
  todayAmount: number;
  weekAmount: number;
  /** True when a slip is written down for today. */
  slipToday: boolean;
}

export interface QuitMomentView {
  id: string;
  kind: MomentKind;
  day: string;
  occurredAt: string | null;
  strength: number | null;
  trigger: Trigger | null;
  helped: Helped | null;
  amount: number | null;
  note: string | null;
  outcome: "passed" | "open" | null;
}

export interface QuitPatterns {
  /** Urges and slips looked at. */
  total: number;
  triggers: { key: Trigger; count: number }[];
  dayParts: { key: DayPart; count: number }[];
  helped: { key: Helped; count: number }[];
}

export interface QuitPlanDetailView {
  plan: QuitPlanView;
  moments: QuitMomentView[];
  /** Null until there are enough moments to say something. */
  patterns: QuitPatterns | null;
}

export interface QuitSettingsView {
  country: string | null;
  contactName: string | null;
  contactPhone: string | null;
  aiSharing: boolean;
  reminderEnabled: boolean;
  reminderTime: string;
  reminderDetail: boolean;
  showOnToday: boolean;
}

export interface QuitOverviewView {
  today: string;
  plans: QuitPlanView[];
  settings: QuitSettingsView;
}

/** What a check-in answers with, so the interface can mark a milestone. */
export interface QuitCheckInResult {
  plan: QuitPlanView;
  counted: boolean;
  /** The milestone this check-in reached, if any. */
  milestone: number | null;
}

/* ----- Rules ----- */

/** The Monday of the week a day belongs to. */
export function weekStart(date: string): string {
  return addDays(date, -((weekdayOf(toDayNumber(date)) + 6) % 7));
}

/** Finished days since the start, at most a week back, that have no answer yet. Oldest first. */
export function openDays(startDate: string, today: string, answered: ReadonlySet<string>) {
  const days: string[] = [];
  for (let back = QUIT_CATCH_UP_DAYS; back >= 1; back -= 1) {
    const date = addDays(today, -back);
    if (date >= startDate && !answered.has(date)) days.push(date);
  }
  return days;
}

/** Whether a day of cutting down stayed within the limit. `weekBefore` is that week's earlier total. */
export function withinLimit(
  plan: { limitAmount: number | null; limitPeriod: "day" | "week" | null },
  used: number,
  weekBefore: number,
): boolean {
  if (plan.limitAmount === null) return false;
  return (plan.limitPeriod === "week" ? weekBefore + used : used) <= plan.limitAmount;
}

/** How much of a usual day was left out, from 0 to 1. Never negative, so totals cannot shrink. */
export function savedShare(
  plan: {
    goal: "quit" | "reduce";
    usualAmount: number | null;
    limitPeriod: "day" | "week" | null;
  },
  counted: boolean,
  used: number | null,
): number {
  if (plan.goal === "quit") return counted ? 1 : 0;
  if (!plan.usualAmount || used === null) return 0;
  const usualDay = plan.limitPeriod === "week" ? plan.usualAmount / 7 : plan.usualAmount;
  return Math.max(0, 1 - used / usualDay);
}

/** The milestone passed when the total moves from `before` to `after`. */
export function milestoneReached(before: number, after: number): number | null {
  return QUIT_MILESTONES.findLast((mark) => mark > before && mark <= after) ?? null;
}

/** The next marker to walk toward. After a year, every further hundred days. */
export function nextMilestone(freeDays: number): number {
  return QUIT_MILESTONES.find((mark) => mark > freeDays) ?? (Math.floor(freeDays / 100) + 1) * 100;
}

export const DAY_PARTS = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  night: "Night",
} as const;
export type DayPart = keyof typeof DAY_PARTS;

export function dayPartOf(hour: number): DayPart {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 22) return "evening";
  return "night";
}

function ranked<K extends string>(values: readonly (K | null)[]): { key: K; count: number }[] {
  const counts = new Map<K, number>();
  for (const value of values) if (value !== null) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count);
}

export function findPatterns(
  moments: readonly {
    kind: MomentKind;
    trigger: Trigger | null;
    helped: Helped | null;
    hour: number | null;
  }[],
): QuitPatterns | null {
  const told = moments.filter((moment) => moment.kind !== "use");
  if (told.length < QUIT_PATTERN_MIN) return null;
  return {
    total: told.length,
    triggers: ranked(told.map((moment) => moment.trigger)),
    dayParts: ranked(told.map((moment) => (moment.hour === null ? null : dayPartOf(moment.hour)))),
    helped: ranked(told.map((moment) => (moment.kind === "urge" ? moment.helped : null))),
  };
}
