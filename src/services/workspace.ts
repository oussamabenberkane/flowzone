import "server-only";
import { desc, eq } from "drizzle-orm";
import {
  workspacePreferences,
  workspaceCompletionEvents,
  habitatCredits,
  focusSessions,
  workspaceSuggestionLog,
  quitPlans,
  quitSettings,
  tasks,
} from "@/server/db/schema";
import { conflict, notFound } from "@/server/http/errors";
import { logWarn } from "@/server/log";
import {
  DEFAULT_WORKSPACE_PREFERENCES,
  workspacePreferencesSchema,
  acceptedFocusMs,
  FOCUS_CREDIT_MS,
  type FocusPulse,
  type FocusSummaryView,
  type WorkspaceInsightsView,
  type WorkspacePreferences,
} from "@/shared/workspace";
import type { ServiceContext } from "./context";
import { patchFor, type InsertOf } from "./db-types";
import { summarizeProgress, XP } from "@/shared/progress";
import { foundIds } from "@/shared/river-finds";

/**
 * River progress is on for everyone until they choose otherwise. Rows saved while it was still
 * opt-in hold `false` without anyone having decided that, so only a recorded choice counts.
 */
function effectivePreferences(
  row:
    Pick<typeof workspacePreferences.$inferSelect, "preferences" | "progressChosenAt"> | undefined,
): WorkspacePreferences {
  const preferences = workspacePreferencesSchema.parse(
    row?.preferences ?? DEFAULT_WORKSPACE_PREFERENCES,
  );
  return row?.progressChosenAt ? preferences : { ...preferences, progressionEnabled: true };
}

export async function getWorkspacePreferences(ctx: ServiceContext): Promise<WorkspacePreferences> {
  const [row] = await ctx.scope.list(workspacePreferences, { limit: 1 });
  return effectivePreferences(row);
}
export async function ensureWorkspace(ctx: ServiceContext) {
  const { row } = await ctx.scope.create(
    workspacePreferences,
    { preferences: { ...DEFAULT_WORKSPACE_PREFERENCES } },
    { clientRequestId: "workspace-v1" },
  );
  return row;
}
export async function saveWorkspacePreferences(ctx: ServiceContext, input: WorkspacePreferences) {
  const preferences = workspacePreferencesSchema.parse(input);
  return ctx.scope.transaction(async (scope) => {
    await scope.lockWorkspace();
    const tx = { ...ctx, scope };
    const row = await ensureWorkspace(tx);
    await scope.updateById(
      workspacePreferences,
      row.id,
      patchFor<typeof workspacePreferences>({
        preferences,
        ...(!row.focusStartedAt && preferences.focusCollectionEnabled
          ? { focusStartedAt: ctx.now }
          : {}),
        ...(preferences.progressionEnabled !== effectivePreferences(row).progressionEnabled
          ? { progressChosenAt: ctx.now }
          : {}),
      }),
    );
    if (!preferences.focusCollectionEnabled) {
      await scope.update(
        focusSessions,
        eq(focusSessions.state, "active"),
        patchFor<typeof focusSessions>({ state: "paused", lastSeenAt: ctx.now }),
      );
    }
    return preferences;
  });
}

async function creditDay(
  ctx: ServiceContext,
  source: "task" | "focus" | "quit",
  eventKey: string,
  xp: number,
) {
  // Called under the owner lock. Lexical date floor also prevents timezone rollback farming.
  const [latest] = await ctx.scope.list(habitatCredits, {
    orderBy: desc(habitatCredits.day),
    limit: 1,
  });
  if (latest && latest.day >= ctx.today) {
    const total = Math.min(XP.dailyMax, latest.xp + xp);
    if (total > latest.xp)
      await ctx.scope.updateById(
        habitatCredits,
        latest.id,
        patchFor<typeof habitatCredits>({ xp: total }),
      );
    return;
  }
  if (await ctx.scope.find(habitatCredits, eq(habitatCredits.eventKey, eventKey))) return;
  const credit = {
    day: ctx.today,
    source,
    eventKey,
    xp: Math.min(XP.dailyMax, XP.firstOfDay + xp),
  } satisfies InsertOf<typeof habitatCredits>;
  await ctx.scope.create(habitatCredits, credit, { clientRequestId: `day:${ctx.today}` });
}

/** Only canonical task services call this; no request body can assert eligibility. */
export async function recordTaskCompletion(
  ctx: ServiceContext,
  taskId: string,
  eventKey: string,
  eligible: boolean,
) {
  // Optional persistence must never make a conventional task operation fail.
  try {
    await ctx.scope.transaction(async (scope) => {
      await scope.lockWorkspace();
      const row = await scope.findById(tasks, taskId);
      if (!row || row.parentTaskId !== null || row.droppedAt !== null) return;
      const result = await scope.create(
        workspaceCompletionEvents,
        { eventKey },
        { clientRequestId: eventKey },
      );
      if (!result.created || !eligible) return;
      const tx = { ...ctx, scope };
      const preferences = await getWorkspacePreferences(tx);
      if (preferences.progressionEnabled) await creditDay(tx, "task", eventKey, XP.task);
    });
  } catch {
    logWarn("workspace.completion_unavailable");
  }
}

/**
 * Experience for showing up while quitting: a check-in, an urge ridden out and a slip written down
 * all earn the same, so nobody gains by hiding one. The caller holds the owner lock.
 */
export async function recordQuitStep(ctx: ServiceContext) {
  for (let n = 1; n <= XP.quitStepsPerDay; n += 1) {
    const eventKey = `quit:${ctx.today}:${n}`;
    const { created } = await ctx.scope.create(
      workspaceCompletionEvents,
      { eventKey },
      { clientRequestId: eventKey },
    );
    if (!created) continue;
    if ((await getWorkspacePreferences(ctx)).progressionEnabled)
      await creditDay(ctx, "quit", eventKey, XP.quitStep);
    return;
  }
}

function focusView(row: typeof focusSessions.$inferSelect): FocusSummaryView {
  return {
    version: 1,
    sessionId: row.sessionId,
    taskId: row.taskId,
    startedAt: row.startedAt.toISOString(),
    endedAt: row.endedAt?.toISOString() ?? null,
    state: row.state,
    activeElapsedMs: row.activeMs,
    sequence: row.sequence,
  };
}
export async function startFocus(ctx: ServiceContext, sessionId: string, taskId: string) {
  return ctx.scope.transaction(async (scope) => {
    await scope.lockWorkspace();
    const task = await scope.findById(tasks, taskId);
    if (!task || task.droppedAt) throw notFound();
    if (!(await getWorkspacePreferences({ ...ctx, scope })).focusCollectionEnabled)
      throw conflict("Focus history is switched off.");
    const existing = await scope.find(focusSessions, eq(focusSessions.sessionId, sessionId));
    if (existing) {
      if (existing.taskId !== taskId)
        throw conflict("That session already belongs to another task.");
      return focusView(existing);
    }
    await scope.update(
      focusSessions,
      eq(focusSessions.state, "active"),
      patchFor<typeof focusSessions>({ state: "paused", lastSeenAt: ctx.now }),
    );
    const { row } = await scope.create(
      focusSessions,
      {
        sessionId,
        taskId,
        startedAt: ctx.now,
        lastSeenAt: ctx.now,
        state: "active",
        day: ctx.today,
      },
      { clientRequestId: sessionId },
    );
    return focusView(row);
  });
}
export async function pulseFocus(ctx: ServiceContext, sessionId: string, input: FocusPulse) {
  return ctx.scope.transaction(async (scope) => {
    await scope.lockWorkspace();
    const tx = { ...ctx, scope };
    const row = await scope.find(focusSessions, eq(focusSessions.sessionId, sessionId));
    if (!row) throw notFound();
    const preferences = await getWorkspacePreferences(tx);
    if (!preferences.focusCollectionEnabled) throw conflict("Focus history is switched off.");
    if (input.sequence <= row.sequence || row.state === "ended") return focusView(row);
    if (input.sequence !== row.sequence + 1)
      throw conflict("Refresh this session before continuing.");
    const delta = acceptedFocusMs(
      input,
      ctx.now.getTime() - row.lastSeenAt.getTime(),
      row.state === "active",
      row.day === ctx.today,
    );
    const dayActiveMs = (row.day === ctx.today ? row.dayActiveMs : 0) + delta;
    let state: "active" | "paused" | "ended" =
      input.action === "end"
        ? "ended"
        : input.action === "pause" || !input.visible
          ? "paused"
          : row.state;
    if (input.action === "resume" && input.visible) {
      await scope.update(
        focusSessions,
        eq(focusSessions.state, "active"),
        patchFor<typeof focusSessions>({ state: "paused", lastSeenAt: ctx.now }),
      );
      state = "active";
    } else if (ctx.now.getTime() - row.lastSeenAt.getTime() > 30_000 && state === "active")
      state = "paused";
    const updated = await scope.updateById(
      focusSessions,
      row.id,
      patchFor<typeof focusSessions>({
        activeMs: row.activeMs + delta,
        dayActiveMs,
        day: ctx.today,
        sequence: input.sequence,
        lastSeenAt: ctx.now,
        state,
        endedAt: state === "ended" ? ctx.now : null,
      }),
    );
    if (!updated) throw notFound();
    // One award for each five minutes completed in this session today, counted once.
    const blocks =
      Math.floor(dayActiveMs / FOCUS_CREDIT_MS) -
      Math.floor((dayActiveMs - delta) / FOCUS_CREDIT_MS);
    if (preferences.progressionEnabled && blocks > 0)
      await creditDay(tx, "focus", `focus:${sessionId}:${ctx.today}`, blocks * XP.focusBlock);
    return focusView(updated);
  });
}
/** The most free days any quitting plan reached. Null when someone has never used quitting support. */
async function bestFreeDays(ctx: ServiceContext): Promise<number | null> {
  const [settings] = await ctx.scope.list(quitSettings, { limit: 1 });
  if (settings && settings.bestFreeDays > 0) return settings.bestFreeDays;
  return (await ctx.scope.count(quitPlans, eq(quitPlans.status, "active"))) > 0 ? 0 : null;
}
export async function getWorkspaceInsights(ctx: ServiceContext): Promise<WorkspaceInsightsView> {
  const preferences = await getWorkspacePreferences(ctx);
  const [settings] = await ctx.scope.list(workspacePreferences, { limit: 1 });
  const credits = await ctx.scope.list(habitatCredits, { orderBy: desc(habitatCredits.day) });
  const focus = await ctx.scope.list(focusSessions, {
    orderBy: desc(focusSessions.startedAt),
    limit: 100,
  });
  const activeDays = credits.map((row) => ({ date: row.day, source: row.source, xp: row.xp }));
  const progress = summarizeProgress(activeDays, ctx.today);
  const quitFreeDays = await bestFreeDays(ctx);
  return {
    version: 1,
    coverage: {
      focusCollectionEnabled: preferences.focusCollectionEnabled,
      focusStartedAt: settings?.focusStartedAt?.toISOString() ?? null,
      historyComplete: false,
      explanation:
        "Only opted-in sessions are recorded. Pauses, background time and missed heartbeats do not count. Up to 100 recent sessions are shown; gaps and earlier work are not reconstructed.",
    },
    activeDays,
    focus: focus.map(focusView),
    cosmeticIds: foundIds({ ...progress, quitFreeDays: quitFreeDays ?? 0 }),
    progress,
    quitFreeDays,
    today: ctx.today,
  };
}
export async function deleteFocusHistory(ctx: ServiceContext) {
  await ctx.scope.transaction(async (scope) => {
    await scope.lockWorkspace();
    await scope.removeAll(focusSessions);
    const row = await ensureWorkspace({ ...ctx, scope });
    await scope.updateById(
      workspacePreferences,
      row.id,
      patchFor<typeof workspacePreferences>({
        focusStartedAt: row.preferences.focusCollectionEnabled ? ctx.now : null,
      }),
    );
  });
}

export const WORKSPACE_TABLES = {
  workspacePreferences,
  workspaceCompletionEvents,
  habitatCredits,
  focusSessions,
  workspaceSuggestionLog,
};
