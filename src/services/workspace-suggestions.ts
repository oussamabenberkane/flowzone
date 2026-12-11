import "server-only";
import { eq } from "drizzle-orm";
import type { ServiceContext } from "./context";
import { ensureWorkspace, getWorkspacePreferences } from "./workspace";
import {
  workspacePreferences,
  workspaceSuggestionLog,
  tasks,
  focusSessions,
} from "@/server/db/schema";
import { patchFor } from "./db-types";
import { consentSwitches, getSettings } from "./settings";
import { isQuietAt, localClock } from "./nudges/policy";
import { suggestionsFor } from "./today";

/** Suppression lease: refresh at most every 30s while focus/writing is open. No content. */
export async function setWorkspacePresence(
  ctx: ServiceContext,
  presence: { focusing: boolean; writing: boolean },
) {
  await ctx.scope.transaction(async (scope) => {
    await scope.lockWorkspace();
    const row = await ensureWorkspace({ ...ctx, scope });
    const until = new Date(ctx.now.getTime() + 90_000);
    await scope.updateById(
      workspacePreferences,
      row.id,
      patchFor<typeof workspacePreferences>({
        focusUntil: presence.focusing ? until : null,
        writingUntil: presence.writing ? until : null,
      }),
    );
  });
}

/** Read-only task suggestion with a server-reserved in-app slot, never a push or auto action. */
export async function reserveWorkspaceSuggestion(
  ctx: ServiceContext,
  input: { clientRequestId: string; focusing: boolean; writing: boolean },
) {
  return ctx.scope.transaction(async (scope) => {
    await scope.lockWorkspace();
    const tx = { ...ctx, scope };
    const none = (reason: string) => ({ version: 1 as const, suggestion: null, reason });
    if (!(await consentSwitches(tx)).ai_features) return none("not_opted_in");
    const preferences = await getWorkspacePreferences(tx);
    if (preferences.proactivity === "off" || preferences.proactivity === "on-request")
      return none("on_request_only");
    if (input.focusing || input.writing) return none("busy");
    const row = await ensureWorkspace(tx);
    if (
      (row.focusUntil && row.focusUntil > ctx.now) ||
      (row.writingUntil && row.writingUntil > ctx.now)
    )
      return none("busy");
    const settings = await getSettings(tx);
    if (
      isQuietAt(
        localClock(ctx.now, ctx.timeZone).time,
        settings.quietHours.start,
        settings.quietHours.end,
      )
    )
      return none("quiet_hours");
    const active = await scope.list(focusSessions, { where: eq(focusSessions.state, "active") });
    if (active.some((session) => ctx.now.getTime() - session.lastSeenAt.getTime() <= 30_000))
      return none("busy");
    // Retrying a request never emits a second unsolicited suggestion, including after a day change.
    if (
      await scope.find(
        workspaceSuggestionLog,
        eq(workspaceSuggestionLog.clientRequestId, input.clientRequestId),
      )
    )
      return none("already_handled");
    const today = await scope.list(workspaceSuggestionLog, {
      where: eq(workspaceSuggestionLog.day, ctx.today),
    });
    const cap = preferences.proactivity === "occasional" ? 1 : 3;
    if (today.length >= cap) return none("daily_cap");
    const candidates = await suggestionsFor(tx, undefined);
    const next = candidates.suggestions.find(
      (item) => !today.some((log) => log.taskId === item.task.id),
    );
    if (!next || !(await scope.findById(tasks, next.task.id))) return none("no_candidate");
    const { row: log } = await scope.create(
      workspaceSuggestionLog,
      { day: ctx.today, slot: today.length + 1, taskId: next.task.id },
      { clientRequestId: input.clientRequestId },
    );
    return {
      version: 1 as const,
      reason: null,
      suggestion: {
        id: log.id,
        taskId: next.task.id,
        title: next.task.title,
        reasons: next.reasons,
      },
    };
  });
}
