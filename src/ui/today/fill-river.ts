"use client";

/**
 * Filling and changing today's river without a form. "Fill my river" puts a few good tasks on it
 * at once: the suggestions for today first (due, started, important), then whatever else is open.
 * Nothing already there is removed, and every change can be undone from its message.
 */
import { TODAY_PLAN_MAX_ITEMS, TODAY_SUGGESTION_SIZE } from "@/shared/tuning";
import type { TaskView } from "@/shared/views";
import { getSuggestions, getToday, listTasks, putPlan } from "@/ui/api/resources";
import { invalidate } from "@/ui/data/query";
import { readEnergy } from "./device-prefs";
import { writePlan } from "./planning";
import { TODAY_KEY } from "./today-data";

/** With fewer suggestions than this, other open tasks join them. */
const FEW = 3;

async function candidates(): Promise<TaskView[]> {
  const suggested = (await getSuggestions(readEnergy() ?? undefined)).suggestions.map(
    (item) => item.task,
  );
  const { tasks } = await listTasks({ status: "open", limit: 50 });
  const now = new Date().toISOString();
  const rest = tasks.filter(
    (task) =>
      !suggested.some((item) => item.id === task.id) &&
      !task.recurrence?.paused &&
      !(task.snoozedUntil && task.snoozedUntil > now),
  );
  return [...suggested, ...rest];
}

/** Replaces the plan, one write at a time. False when another change is still being saved. */
export function saveOrder(date: string, taskIds: string[]): Promise<boolean> {
  return writePlan(async () => {
    await putPlan(date, { taskIds, confirmed: true });
    await invalidate(TODAY_KEY);
  });
}

/** What changed, so it can be said and undone. Null when there was nothing to add. */
export interface RiverChange {
  date: string;
  before: string[];
  tasks: TaskView[];
}

export async function fillRiver(): Promise<RiverChange | null> {
  const [{ date, plan }, options] = await Promise.all([getToday(), candidates()]);
  const before = plan.tasks.map((task) => task.id);
  const free = options.filter((task) => !before.includes(task.id));
  const wanted = Math.max(FEW, Math.min(TODAY_SUGGESTION_SIZE, free.length));
  const tasks = free.slice(0, Math.min(wanted, TODAY_PLAN_MAX_ITEMS - before.length));
  if (tasks.length === 0) return null;
  await saveOrder(date, [...before, ...tasks.map((task) => task.id)]);
  return { date, before, tasks };
}

/** Puts another task in this one's place. `seen` keeps tapping from going round in circles. */
export async function swapTask(id: string, seen: Set<string>): Promise<RiverChange | null> {
  const [{ date, plan }, options] = await Promise.all([getToday(), candidates()]);
  const before = plan.tasks.map((task) => task.id);
  seen.add(id);
  const free = options.filter((task) => !before.includes(task.id));
  let other = free.find((task) => !seen.has(task.id));
  if (!other) {
    seen.clear();
    seen.add(id);
    other = free[0];
  }
  if (!other) return null;
  const next = other;
  await saveOrder(
    date,
    before.map((item) => (item === id ? next.id : item)),
  );
  return { date, before, tasks: [next] };
}
