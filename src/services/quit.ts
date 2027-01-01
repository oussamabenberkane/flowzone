import "server-only";
import { and, desc, eq, gte, inArray } from "drizzle-orm";
import type { z } from "zod";
import { quitDays, quitMoments, quitPlans, quitSettings } from "@/server/db/schema";
import { conflict, notFound, validationFailed } from "@/server/http/errors";
import { addDays } from "@/shared/calendar";
import {
  QUIT_CATCH_UP_DAYS,
  QUIT_MAX_PLANS,
  findPatterns,
  milestoneReached,
  openDays,
  savedShare,
  weekStart,
  withinLimit,
  type QuitCheckInInput,
  type QuitCheckInResult,
  type QuitMomentInput,
  type QuitMomentPatch,
  type QuitMomentView,
  type QuitOverviewView,
  type QuitPlanDetailView,
  type QuitPlanView,
  type QuitSettingsView,
  type UpdateQuitPlanInput,
  type UpdateQuitSettingsInput,
  type createQuitPlanSchema,
} from "@/shared/quit";
import type { Helped, Trigger } from "@/shared/quit-options";
import type { ServiceContext } from "./context";
import { type InsertOf, patchFor } from "./db-types";
import { recordQuitStep } from "./workspace";

/**
 * Quitting support. Contract: docs/contracts/quitting.md.
 *
 * The one rule to keep: a day that was counted is never taken back, and neither is what it saved.
 * Texts, names and numbers in here are never logged.
 */

type PlanRow = typeof quitPlans.$inferSelect;
type DayRow = typeof quitDays.$inferSelect;
type MomentRow = typeof quitMoments.$inferSelect;
type SettingsRow = typeof quitSettings.$inferSelect;

const MOMENTS_SHOWN = 100;
const PATTERN_DAYS = 90;

const fieldError = (field: string, message: string) => validationFailed([{ field, message }]);

/** Runs `work` in one transaction, with this person's other changes waiting their turn. */
function locked<R>(ctx: ServiceContext, work: (tx: ServiceContext) => Promise<R>): Promise<R> {
  return ctx.scope.transaction(async (scope) => {
    await scope.lockWorkspace();
    return work({ ...ctx, scope });
  });
}

/* ----- Settings ----- */

async function settingsRow(ctx: ServiceContext): Promise<SettingsRow> {
  const [existing] = await ctx.scope.list(quitSettings, { limit: 1 });
  if (existing) return existing;
  const { row } = await ctx.scope.create(quitSettings, {}, { clientRequestId: "quit-settings" });
  return row;
}

function settingsView(row: SettingsRow | undefined): QuitSettingsView {
  return {
    country: row?.country ?? null,
    contactName: row?.contactName ?? null,
    contactPhone: row?.contactPhone ?? null,
    aiSharing: row?.aiSharing ?? false,
    reminderEnabled: row?.reminderEnabled ?? false,
    reminderTime: row?.reminderTime ?? "09:00",
    reminderDetail: row?.reminderDetail ?? false,
    showOnToday: row?.showOnToday ?? true,
  };
}

/** Reads the choices without creating a row for someone who never opened this part of the app. */
export async function getQuitSettings(ctx: ServiceContext): Promise<QuitSettingsView> {
  const [row] = await ctx.scope.list(quitSettings, { limit: 1 });
  return settingsView(row);
}

export async function updateQuitSettings(
  ctx: ServiceContext,
  input: UpdateQuitSettingsInput,
): Promise<QuitSettingsView> {
  const row = await settingsRow(ctx);
  const patch = {
    ...input,
    ...(input.contactName !== undefined ? { contactName: input.contactName || null } : {}),
  };
  if (Object.keys(patch).length === 0) return settingsView(row);
  const updated = await ctx.scope.updateById(
    quitSettings,
    row.id,
    patchFor<typeof quitSettings>(patch),
  );
  return settingsView(updated ?? row);
}

/* ----- Views ----- */

function planView(
  ctx: ServiceContext,
  row: PlanRow,
  days: readonly DayRow[],
  recent: readonly MomentRow[],
  urgesPassed: number,
): QuitPlanView {
  const sum = (pick: (day: DayRow) => number | null) =>
    days.reduce((total, day) => total + (pick(day) ?? 0), 0);
  const todayAmount = tallyFor(recent, ctx.today);
  return {
    id: row.id,
    type: row.type,
    label: row.label,
    goal: row.goal,
    limitAmount: row.limitAmount,
    limitUnit: row.limitUnit,
    limitPeriod: row.limitPeriod,
    usualAmount: row.usualAmount,
    reasons: row.reasons,
    startDate: row.startDate,
    weeklySpendCents: row.weeklySpendCents,
    currency: row.currency,
    currencyLocked: days.some((day) => (day.savedCents ?? 0) > 0),
    weeklyMinutes: row.weeklyMinutes,
    status: row.status,
    freeDays: freeDaysOf(row, days),
    savedCents: Math.round(sum((day) => day.savedCents)),
    savedMinutes: Math.round(sum((day) => day.savedMinutes)),
    urgesPassed,
    openDays:
      row.status === "active"
        ? openDays(row.startDate, ctx.today, new Set(days.map((day) => day.day)))
        : [],
    todayAmount,
    weekAmount: usedBefore(days, recent, ctx.today) + todayAmount,
    slipToday: recent.some((moment) => moment.kind === "slip" && moment.day === ctx.today),
  };
}

const freeDaysOf = (plan: PlanRow, days: readonly DayRow[]) =>
  plan.carriedDays + days.filter((day) => day.counted).length;

/** What was added to the tally on one day. */
function tallyFor(moments: readonly MomentRow[], day: string): number {
  return moments
    .filter((moment) => moment.kind === "use" && moment.day === day)
    .reduce((total, moment) => total + (moment.amount ?? 1), 0);
}

/** The total for the days of that week before `day`: the answer given, or the tally until then. */
function usedBefore(days: readonly DayRow[], moments: readonly MomentRow[], day: string): number {
  let total = 0;
  for (let date = weekStart(day); date < day; date = addDays(date, 1)) {
    total += days.find((row) => row.day === date)?.amount ?? tallyFor(moments, date);
  }
  return total;
}

/** Enough recent moments for the tallies: the catch-up days and the whole week around them. */
function recentMoments(ctx: ServiceContext, planId?: string): Promise<MomentRow[]> {
  const from = gte(quitMoments.day, weekStart(addDays(ctx.today, -QUIT_CATCH_UP_DAYS)));
  return ctx.scope.list(quitMoments, {
    where: planId ? and(eq(quitMoments.planId, planId), from) : from,
  });
}

const urgePassed = and(eq(quitMoments.kind, "urge"), eq(quitMoments.outcome, "passed"));

async function loadPlan(ctx: ServiceContext, id: string): Promise<PlanRow> {
  const row = await ctx.scope.findById(quitPlans, id);
  if (!row) throw notFound();
  return row;
}

const daysOf = (ctx: ServiceContext, planId: string) =>
  ctx.scope.list(quitDays, { where: eq(quitDays.planId, planId) });

async function viewOf(ctx: ServiceContext, row: PlanRow): Promise<QuitPlanView> {
  const days = await daysOf(ctx, row.id);
  const recent = await recentMoments(ctx, row.id);
  const passed = await ctx.scope.count(
    quitMoments,
    and(eq(quitMoments.planId, row.id), urgePassed),
  );
  return planView(ctx, row, days, recent, passed);
}

export async function listQuitPlans(ctx: ServiceContext): Promise<QuitPlanView[]> {
  const rows = await ctx.scope.list(quitPlans, {
    orderBy: [quitPlans.status, quitPlans.createdAt],
  });
  if (rows.length === 0) return [];
  const days = await ctx.scope.list(quitDays);
  const recent = await recentMoments(ctx);
  const passed = await ctx.scope.countBy(quitMoments, quitMoments.planId, urgePassed);
  return rows.map((row) =>
    planView(
      ctx,
      row,
      days.filter((day) => day.planId === row.id),
      recent.filter((moment) => moment.planId === row.id),
      passed.get(row.id) ?? 0,
    ),
  );
}

export async function getQuitOverview(ctx: ServiceContext): Promise<QuitOverviewView> {
  const plans = await listQuitPlans(ctx);
  return { today: ctx.today, plans, settings: await getQuitSettings(ctx) };
}

function momentView(row: MomentRow): QuitMomentView {
  return {
    id: row.id,
    kind: row.kind,
    day: row.day,
    occurredAt: row.occurredAt?.toISOString() ?? null,
    strength: row.strength,
    trigger: row.trigger as Trigger | null,
    helped: row.helped as Helped | null,
    amount: row.amount,
    note: row.note,
    outcome: row.outcome,
  };
}

function hourIn(timeZone: string, instant: Date): number {
  return Number(
    new Intl.DateTimeFormat("en-US", { timeZone, hour: "2-digit", hourCycle: "h23" }).format(
      instant,
    ),
  );
}

export async function getQuitPlan(ctx: ServiceContext, id: string): Promise<QuitPlanDetailView> {
  const row = await loadPlan(ctx, id);
  const moments = await ctx.scope.list(quitMoments, {
    where: eq(quitMoments.planId, id),
    orderBy: [desc(quitMoments.day), desc(quitMoments.createdAt)],
    limit: MOMENTS_SHOWN,
  });
  const told = await ctx.scope.list(quitMoments, {
    where: and(
      eq(quitMoments.planId, id),
      inArray(quitMoments.kind, ["urge", "slip"]),
      gte(quitMoments.day, addDays(ctx.today, -PATTERN_DAYS)),
    ),
  });
  return {
    plan: await viewOf(ctx, row),
    moments: moments.map(momentView),
    patterns: findPatterns(
      told.map((moment) => ({
        kind: moment.kind,
        trigger: moment.trigger as Trigger | null,
        helped: moment.helped as Helped | null,
        hour: moment.occurredAt ? hourIn(ctx.timeZone, moment.occurredAt) : null,
      })),
    ),
  };
}

/* ----- Plans ----- */

type PlanFields = Pick<
  InsertOf<typeof quitPlans>,
  "goal" | "limitAmount" | "limitUnit" | "limitPeriod" | "weeklySpendCents" | "currency"
>;

function checkPlan(plan: PlanFields) {
  if (plan.goal === "reduce") {
    if (plan.limitAmount == null) throw fieldError("limitAmount", "Set a limit to aim for.");
    if (!plan.limitUnit) throw fieldError("limitUnit", "Say what you are counting.");
    if (!plan.limitPeriod) throw fieldError("limitPeriod", "Choose a day or a week.");
  }
  if (plan.weeklySpendCents && !plan.currency) throw fieldError("currency", "Choose a currency.");
}

function checkStart(ctx: ServiceContext, startDate: string) {
  if (startDate < addDays(ctx.today, -QUIT_CATCH_UP_DAYS))
    throw fieldError(
      "startDate",
      "Choose a day within the last week. Add the free days you already have instead.",
    );
  if (startDate > addDays(ctx.today, 366))
    throw fieldError("startDate", "Choose a day within the next year.");
}

export async function createQuitPlan(
  ctx: ServiceContext,
  input: z.output<typeof createQuitPlanSchema>,
): Promise<{ plan: QuitPlanView; created: boolean }> {
  const { clientRequestId, ...fields } = input;
  const values = {
    ...fields,
    startDate: fields.startDate ?? ctx.today,
    carriedDays: fields.goal === "quit" ? fields.carriedDays : 0,
  } satisfies InsertOf<typeof quitPlans>;
  checkPlan(values);
  checkStart(ctx, values.startDate);
  return locked(ctx, async (tx) => {
    // A retry must get its plan back even when the list has filled up since.
    const { row, created } = await tx.scope.create(quitPlans, values, { clientRequestId });
    if (created) {
      if ((await tx.scope.count(quitPlans)) > QUIT_MAX_PLANS)
        throw conflict(`You can keep up to ${QUIT_MAX_PLANS} plans. Delete one first.`);
      await raiseBest(tx, row.carriedDays);
    }
    return { plan: await viewOf(tx, row), created };
  });
}

export async function updateQuitPlan(
  ctx: ServiceContext,
  id: string,
  patch: UpdateQuitPlanInput,
): Promise<QuitPlanView> {
  return locked(ctx, async (tx) => {
    const current = await loadPlan(tx, id);
    const next = { ...current, ...patch };
    checkPlan(next);
    const days = await daysOf(tx, id);
    if (patch.startDate !== undefined && patch.startDate !== current.startDate) {
      if (days.length > 0) throw conflict("This plan has already started.");
      checkStart(tx, patch.startDate);
    }
    if (next.currency !== current.currency && days.some((day) => (day.savedCents ?? 0) > 0))
      throw conflict("Your total is already in another currency.");

    if (Object.keys(patch).length > 0)
      await tx.scope.updateById(quitPlans, id, patchFor<typeof quitPlans>(patch));

    // Money or time added for the first time also covers the days already answered. A later change
    // only applies from then on, so a total never drops.
    for (const day of days) {
      const saved = savingsFor(next, day.counted, day.amount);
      const missing = {
        ...(day.savedCents === null && saved.savedCents !== null
          ? { savedCents: saved.savedCents }
          : {}),
        ...(day.savedMinutes === null && saved.savedMinutes !== null
          ? { savedMinutes: saved.savedMinutes }
          : {}),
      };
      if (Object.keys(missing).length > 0)
        await tx.scope.updateById(quitDays, day.id, patchFor<typeof quitDays>(missing));
    }
    return viewOf(tx, await loadPlan(tx, id));
  });
}

/** Removes the plan with its days and moments. River finds and journal entries stay. */
export async function deleteQuitPlan(ctx: ServiceContext, id: string): Promise<void> {
  if (!(await ctx.scope.removeById(quitPlans, id))) throw notFound();
}

function savingsFor(plan: PlanRow, counted: boolean, amount: number | null) {
  const share = savedShare(plan, counted, amount);
  return {
    savedCents: plan.weeklySpendCents === null ? null : (plan.weeklySpendCents / 7) * share,
    savedMinutes: plan.weeklyMinutes === null ? null : (plan.weeklyMinutes / 7) * share,
  };
}

/** Remembers the most free days reached, so a river find outlives the plan that earned it. */
async function raiseBest(ctx: ServiceContext, freeDays: number) {
  const settings = await settingsRow(ctx);
  if (freeDays > settings.bestFreeDays)
    await ctx.scope.updateById(
      quitSettings,
      settings.id,
      patchFor<typeof quitSettings>({ bestFreeDays: freeDays }),
    );
}

/* ----- Check-ins and moments ----- */

function checkDay(ctx: ServiceContext, plan: PlanRow, day: string, latest: string) {
  if (day < plan.startDate) throw fieldError("day", "That day is before your plan starts.");
  if (day > latest || day < addDays(ctx.today, -QUIT_CATCH_UP_DAYS))
    throw fieldError(
      "day",
      latest < ctx.today
        ? "Choose a finished day from the last week."
        : "Choose a day from the last week.",
    );
}

/** Answers for one finished day. Repeating it changes nothing. */
export async function checkInQuitDay(
  ctx: ServiceContext,
  id: string,
  input: QuitCheckInInput,
): Promise<QuitCheckInResult> {
  return locked(ctx, async (tx) => {
    const plan = await loadPlan(tx, id);
    checkDay(tx, plan, input.day, addDays(tx.today, -1));
    const days = await daysOf(tx, id);
    const existing = days.find((row) => row.day === input.day);
    if (existing?.counted) return { plan: await viewOf(tx, plan), counted: true, milestone: null };

    let counted = true;
    let amount: number | null = null;
    if (plan.goal === "reduce") {
      if (input.amount === undefined) throw fieldError("amount", "Add how much it was.");
      amount = input.amount;
      const moments = await recentMoments(tx, id);
      counted = withinLimit(plan, amount, usedBefore(days, moments, input.day));
    } else if (existing) {
      throw conflict("A slip is written down for that day. Remove it first if it is a mistake.");
    }

    const values = { counted, amount, ...savingsFor(plan, counted, amount) };
    if (existing) {
      // Correcting an answer may raise what was saved, never lower it.
      await tx.scope.updateById(
        quitDays,
        existing.id,
        patchFor<typeof quitDays>({
          ...values,
          savedCents: larger(existing.savedCents, values.savedCents),
          savedMinutes: larger(existing.savedMinutes, values.savedMinutes),
        }),
      );
    } else {
      const row = { planId: id, day: input.day, ...values } satisfies InsertOf<typeof quitDays>;
      await tx.scope.create(quitDays, row);
      await recordQuitStep(tx);
    }
    const before = freeDaysOf(plan, days);
    const after = before + (counted ? 1 : 0);
    await raiseBest(tx, after);
    return {
      plan: await viewOf(tx, plan),
      counted,
      milestone: milestoneReached(before, after),
    };
  });
}

const larger = (a: number | null, b: number | null) =>
  a === null ? b : b === null ? a : Math.max(a, b);

export async function addQuitMoment(
  ctx: ServiceContext,
  id: string,
  input: QuitMomentInput,
): Promise<{ moment: QuitMomentView; plan: QuitPlanView; created: boolean }> {
  return locked(ctx, async (tx) => {
    const plan = await loadPlan(tx, id);
    const day = input.day ?? tx.today;
    if (input.kind === "slip" && plan.goal === "reduce")
      throw fieldError("kind", "Add it to your tally instead.");
    if (input.kind === "use" && plan.goal === "quit")
      throw fieldError("kind", "Write it down as a slip instead.");
    if (input.kind !== "urge") checkDay(tx, plan, day, tx.today);

    const values = {
      planId: id,
      kind: input.kind,
      day: input.kind === "urge" ? tx.today : day,
      occurredAt: input.kind === "urge" || day === tx.today ? tx.now : null,
      strength: input.strength ?? null,
      trigger: input.trigger ?? null,
      helped: input.helped ?? null,
      amount: input.kind === "use" ? (input.amount ?? 1) : null,
      note: input.note || null,
      outcome: input.kind === "urge" ? (input.outcome ?? "passed") : null,
    } satisfies InsertOf<typeof quitMoments>;
    const { row, created } = await tx.scope.create(quitMoments, values, {
      clientRequestId: input.clientRequestId,
    });
    if (created) {
      // A slip answers for its day: that day is not added. If it was counted already, it stays.
      if (input.kind === "slip" && !(await dayRow(tx, id, day)))
        await tx.scope.create(quitDays, {
          planId: id,
          day,
          counted: false,
        } satisfies InsertOf<typeof quitDays>);
      if (input.kind !== "use") await recordQuitStep(tx);
    }
    return { moment: momentView(row), plan: await viewOf(tx, plan), created };
  });
}

const dayRow = (ctx: ServiceContext, planId: string, day: string) =>
  ctx.scope.find(quitDays, and(eq(quitDays.planId, planId), eq(quitDays.day, day))!);

/** Adds what helped to something already written down. It earns nothing a second time. */
export async function updateQuitMoment(
  ctx: ServiceContext,
  id: string,
  patch: QuitMomentPatch,
): Promise<QuitMomentView> {
  const row = await ctx.scope.updateById(
    quitMoments,
    id,
    patchFor<typeof quitMoments>({ helped: patch.helped }),
  );
  if (!row) throw notFound();
  return momentView(row);
}

/** Removes something logged by mistake. Removing the only slip of a day lets that day be answered. */
export async function deleteQuitMoment(ctx: ServiceContext, id: string): Promise<void> {
  await locked(ctx, async (tx) => {
    const row = await tx.scope.findById(quitMoments, id);
    if (!row) throw notFound();
    await tx.scope.removeById(quitMoments, id);
    if (row.kind !== "slip") return;
    const another = await tx.scope.find(
      quitMoments,
      and(
        eq(quitMoments.planId, row.planId),
        eq(quitMoments.day, row.day),
        eq(quitMoments.kind, "slip"),
      )!,
    );
    if (another) return;
    const day = await dayRow(tx, row.planId, row.day);
    if (day && !day.counted) await tx.scope.removeById(quitDays, day.id);
  });
}

/* ----- For reminders and the AI ----- */

/** The plan a daily reminder is about: the first active one still waiting for yesterday. */
export async function quitReminderDue(
  ctx: ServiceContext,
  time: string,
): Promise<{ label: string | null } | null> {
  const settings = await getQuitSettings(ctx);
  if (!settings.reminderEnabled || time < settings.reminderTime) return null;
  const yesterday = addDays(ctx.today, -1);
  const waiting = (await listQuitPlans(ctx)).find((plan) => plan.openDays.includes(yesterday));
  if (!waiting) return null;
  return { label: settings.reminderDetail ? waiting.label : null };
}

export interface QuitAiSummary {
  name: string;
  goal: "quit" | "cut down";
  freeDays: number;
  limit: string | null;
  reasons: string;
  commonTriggers: string[];
  whatHelped: string[];
}

/** Null unless the person switched sharing on. Never includes slip notes or the trusted contact. */
export async function quitSummaryForAi(ctx: ServiceContext): Promise<QuitAiSummary[] | null> {
  if (!(await getQuitSettings(ctx)).aiSharing) return null;
  const active = await ctx.scope.list(quitPlans, { where: eq(quitPlans.status, "active") });
  return Promise.all(
    active.map(async ({ id }) => {
      const { plan, patterns } = await getQuitPlan(ctx, id);
      return {
        name: plan.label,
        goal: plan.goal === "quit" ? ("quit" as const) : ("cut down" as const),
        freeDays: plan.freeDays,
        limit:
          plan.goal === "reduce"
            ? `${plan.limitAmount} ${plan.limitUnit} a ${plan.limitPeriod}`
            : null,
        reasons: plan.reasons.slice(0, 400),
        commonTriggers: (patterns?.triggers ?? []).slice(0, 3).map((item) => item.key),
        whatHelped: (patterns?.helped ?? []).slice(0, 3).map((item) => item.key),
      };
    }),
  );
}
