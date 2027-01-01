/** Which tasks the Tasks screen shows: `/tasks?project=<id>`, or this for tasks without one. */
export const NO_PROJECT = "none";

export const tasksHref = (project: string | null) =>
  project ? `/tasks?project=${project}` : "/tasks";

/** How much of a project is finished, from 0 to 1. Its island grows greener with it. */
export function grownOf({ taskCounts }: { taskCounts?: { open: number; completed: number } }) {
  const total = (taskCounts?.open ?? 0) + (taskCounts?.completed ?? 0);
  return total === 0 ? 0 : (taskCounts?.completed ?? 0) / total;
}
