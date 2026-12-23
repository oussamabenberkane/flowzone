import type { TaskView } from "@/shared/views";

/** Plan order, rather than priority or elapsed time, determines the next action. */
export function nextPlannedTask(tasks: readonly TaskView[]): TaskView | null {
  return tasks.find((task) => task.status !== "completed" && !task.recurrence?.paused) ?? null;
}

export function movePlannedTask<T extends { id: string }>(
  tasks: readonly T[],
  id: string,
  direction: "up" | "down",
): T[] {
  const next = [...tasks];
  const index = next.findIndex((task) => task.id === id);
  const target = index + (direction === "up" ? -1 : 1);
  if (index < 0 || target < 0 || target >= next.length) return next;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export const REFLECTION_START_HOUR = 19;

/** Fail closed for an invalid zone or a stale account day, including around midnight. */
export function reflectionEligible(now: Date, timeZone: string, today: string): boolean {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23",
    }).formatToParts(now);
    const value = (type: string) => parts.find((part) => part.type === type)?.value;
    return (
      `${value("year")}-${value("month")}-${value("day")}` === today &&
      Number(value("hour")) >= REFLECTION_START_HOUR
    );
  } catch {
    return false;
  }
}

/** A shared lock prevents overlapping plan edits from different task rows. */
export function createPlanWriter() {
  let pending = false;
  return async (write: () => Promise<void>): Promise<boolean> => {
    if (pending) return false;
    pending = true;
    try {
      await write();
      return true;
    } finally {
      pending = false;
    }
  };
}

export const writePlan = createPlanWriter();
