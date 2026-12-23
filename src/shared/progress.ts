/**
 * How the river grows. Every number here only goes up: nothing resets, expires or is taken away,
 * and a gap between active days costs nothing.
 */

/** Experience for one local day is capped, so a very long day never becomes the way to play. */
export const XP = {
  task: 20,
  firstOfDay: 10,
  focusBlock: 5,
  /** A quitting check-in, an urge ridden out or a slip written down. All the same, on purpose. */
  quitStep: 5,
  quitStepsPerDay: 3,
  dailyMax: 250,
} as const;

export interface ProgressDay {
  date: string;
  xp: number;
}

export interface ProgressSummary {
  totalXp: number;
  todayXp: number;
  level: number;
  /** Total experience at which the current level began, and at which the next one begins. */
  levelStartXp: number;
  nextLevelXp: number;
  activeDayCount: number;
  earnedToday: boolean;
}

/** Total experience needed to reach a level: 0, 60, 160, 300, 480, 700… */
export function xpForLevel(level: number): number {
  return 20 * (level - 1) * (level + 1);
}

export function levelForXp(totalXp: number): number {
  let level = 1;
  while (totalXp >= xpForLevel(level + 1)) level += 1;
  return level;
}

export function summarizeProgress(days: readonly ProgressDay[], today: string): ProgressSummary {
  const byDate = new Map(days.map((day) => [day.date, day.xp]));
  const totalXp = [...byDate.values()].reduce((sum, xp) => sum + xp, 0);
  const level = levelForXp(totalXp);
  return {
    totalXp,
    todayXp: byDate.get(today) ?? 0,
    level,
    levelStartXp: xpForLevel(level),
    nextLevelXp: xpForLevel(level + 1),
    activeDayCount: byDate.size,
    earnedToday: byDate.has(today),
  };
}
