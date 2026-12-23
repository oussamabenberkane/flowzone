/** Things that settle along the river. Cosmetic only, and once found they stay. */
export type FindUnlock = { level: number } | { days: number } | { freeDays: number };

export const RIVER_FINDS = [
  { id: "water-lilies", name: "Water lilies", unlock: { level: 2 } },
  { id: "river-stones", name: "Stepping stones", unlock: { days: 3 } },
  { id: "dragonfly", name: "Dragonfly", unlock: { level: 3 } },
  { id: "kingfisher", name: "Kingfisher", unlock: { level: 4 } },
  { id: "bank-reeds", name: "Bulrushes", unlock: { days: 7 } },
  { id: "footbridge", name: "Footbridge", unlock: { level: 5 } },
  { id: "heron", name: "Heron", unlock: { level: 6 } },
  { id: "otter", name: "Otter", unlock: { level: 7 } },
  { id: "lantern-glow", name: "Lanterns", unlock: { days: 14 } },
  { id: "willow", name: "Willow", unlock: { level: 8 } },
  { id: "fireflies", name: "Fireflies", unlock: { level: 9 } },
  { id: "cabin", name: "Cabin", unlock: { level: 10 } },
  { id: "deer", name: "Deer", unlock: { level: 11 } },
  { id: "northern-lights", name: "Northern lights", unlock: { level: 12 } },
  // From quitting support. Only shown to someone who uses it (see `visibleFinds`).
  { id: "swan", name: "Swan", unlock: { freeDays: 7 } },
  { id: "blossom-tree", name: "Blossom tree", unlock: { freeDays: 30 } },
  { id: "balloon", name: "Hot-air balloon", unlock: { freeDays: 90 } },
] as const satisfies ReadonlyArray<{ id: string; name: string; unlock: FindUnlock }>;

export type RiverFind = (typeof RIVER_FINDS)[number];
export type RiverFindId = RiverFind["id"];

interface Reached {
  level: number;
  activeDayCount: number;
  quitFreeDays: number;
}

export function isFound(find: RiverFind, reached: Reached): boolean {
  if ("level" in find.unlock) return reached.level >= find.unlock.level;
  if ("days" in find.unlock) return reached.activeDayCount >= find.unlock.days;
  return reached.quitFreeDays >= find.unlock.freeDays;
}

/** The finds to list. `quitFreeDays` is null when someone does not use quitting support. */
export function visibleFinds(quitFreeDays: number | null): RiverFind[] {
  return RIVER_FINDS.filter((find) => quitFreeDays !== null || !("freeDays" in find.unlock));
}

export function foundIds(reached: Reached): RiverFindId[] {
  return RIVER_FINDS.filter((find) => isFound(find, reached)).map((find) => find.id);
}

/** What it takes, in words: "Level 4", "7 active days" or "7 free days". */
export function unlockLabel(find: RiverFind): string {
  if ("level" in find.unlock) return `Level ${find.unlock.level}`;
  if ("days" in find.unlock) return `${find.unlock.days} active days`;
  return `${find.unlock.freeDays} free days`;
}
