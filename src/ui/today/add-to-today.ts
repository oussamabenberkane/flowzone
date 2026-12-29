"use client";

/**
 * Puts one task at the end of today's river, from anywhere in the app. The plan is read fresh
 * first, because saving replaces the whole plan and another screen or device may have changed it.
 */
import { TODAY_PLAN_MAX_ITEMS } from "@/shared/tuning";
import { messageFor } from "@/ui/api/client";
import { getToday, putPlan } from "@/ui/api/resources";
import { invalidate, useQuery } from "@/ui/data/query";
import { useToast } from "@/ui/toast";
import { writePlan } from "./planning";
import { loadToday, TODAY_KEY } from "./today-data";

export type AddedToToday = "added" | "full" | "busy";

export const RIVER_FULL = `Today's river is full (${TODAY_PLAN_MAX_ITEMS} tasks).`;

export async function addToToday(taskId: string): Promise<AddedToToday> {
  let result: AddedToToday = "added";
  const applied = await writePlan(async () => {
    const { date, plan } = await getToday();
    const ids = plan.tasks.map((task) => task.id);
    if (ids.includes(taskId)) return;
    if (ids.length >= TODAY_PLAN_MAX_ITEMS) {
      result = "full";
      return;
    }
    await putPlan(date, { taskIds: [...ids, taskId] });
    await invalidate(TODAY_KEY);
  });
  return applied ? result : "busy";
}

/** Whether a task is on today's river, and a way to put it there that says what happened. */
export function useAddToToday() {
  const toast = useToast();
  const data = useQuery(TODAY_KEY, loadToday).data;
  return {
    /** Null until Today has loaded, or while only its saved copy is there. */
    onToday: (taskId: string): boolean | null =>
      data && data.savedAt === null
        ? data.today.plan.tasks.some((task) => task.id === taskId)
        : null,
    async add(taskId: string) {
      try {
        const result = await addToToday(taskId);
        toast.show(
          result === "added"
            ? "On today's river."
            : result === "full"
              ? RIVER_FULL
              : "The plan is saving. Try again in a moment.",
        );
      } catch (error) {
        toast.show(messageFor(error), { tone: "problem" });
      }
    },
  };
}
