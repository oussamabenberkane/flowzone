import "server-only";
import { desc, eq } from "drizzle-orm";
import {
  workspacePreferences,
  workspaceCompletionEvents,
  habitatCredits,
  focusSessions,
  workspaceSuggestionLog,
  tasks,
} from "@/server/db/schema";
import { conflict, notFound } from "@/server/http/errors";
import { logWarn } from "@/server/log";
import {
  DEFAULT_WORKSPACE_PREFERENCES,
  workspacePreferencesSchema,
  acceptedFocusMs,
  COSMETIC_MILESTONES,
  FOCUS_CREDIT_MS,
  type FocusPulse,
  type FocusSummaryView,
  type WorkspaceInsightsView,
  type WorkspacePreferences,
} from "@/shared/workspace";
import type { ServiceContext } from "./context";
import { patchFor } from "./db-types";

export async function getWorkspacePreferences(ctx: ServiceContext): Promise<WorkspacePreferences> {
  const [row] = await ctx.scope.list(workspacePreferences, { limit: 1 });
  return workspacePreferencesSchema.parse(row?.preferences ?? DEFAULT_WORKSPACE_PREFERENCES);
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

async function creditDay(ctx: ServiceContext, source: "task" | "focus", eventKey: string) {
  // Called under the owner lock. Lexical date floor also prevents timezone rollback farming.
  const [latest] = await ctx.scope.list(habitatCredits, {
    orderBy: desc(habitatCredits.day),
    limit: 1,
  });
  if (latest && latest.day >= ctx.today) return;
  if (await ctx.scope.find(habitatCredits, eq(habitatCredits.eventKey, eventKey))) return;
  await ctx.scope.create(
    habitatCredits,
    { day: ctx.today, source, eventKey },
    { clientRequestId: `day:${ctx.today}` },
  );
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
      if (preferences.progressionEnabled) await creditDay(tx, "task", eventKey);
    });
  } catch {
    logWarn("workspace.completion_unavailable");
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
    if (preferences.progressionEnabled && dayActiveMs >= FOCUS_CREDIT_MS)
      await creditDay(tx, "focus", `focus:${sessionId}:${ctx.today}`);
    return focusView(updated);
  });
}
export async function getWorkspaceInsights(ctx: ServiceContext): Promise<WorkspaceInsightsView> {
  const preferences = await getWorkspacePreferences(ctx);
  const [settings] = await ctx.scope.list(workspacePreferences, { limit: 1 });
  const credits = await ctx.scope.list(habitatCredits, { orderBy: desc(habitatCredits.day) });
  const focus = await ctx.scope.list(focusSessions, {
    orderBy: desc(focusSessions.startedAt),
    limit: 100,
  });
  return {
    version: 1,
    coverage: {
      focusCollectionEnabled: preferences.focusCollectionEnabled,
      focusStartedAt: settings?.focusStartedAt?.toISOString() ?? null,
      historyComplete: false,
      explanation:
        "Only opted-in sessions are recorded. Pauses, background time and missed heartbeats do not count. Up to 100 recent sessions are shown; gaps and earlier work are not reconstructed.",
    },
    activeDays: credits.map((row) => ({ date: row.day, source: row.source })),
    focus: focus.map(focusView),
    cosmeticIds: COSMETIC_MILESTONES.filter((m) => credits.length >= m.days).map((m) => m.id),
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
