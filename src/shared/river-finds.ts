/** Things that settle along the river. Cosmetic only, and once found they stay. */
export type FindUnlock = { level: number } | { days: number };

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
] as const satisfies ReadonlyArray<{ id: string; name: string; unlock: FindUnlock }>;

export type RiverFind = (typeof RIVER_FINDS)[number];
export type RiverFindId = RiverFind["id"];

interface Reached {
  level: number;
  activeDayCount: number;
}

export function isFound(find: RiverFind, reached: Reached): boolean {
  return "level" in find.unlock
    ? reached.level >= find.unlock.level
    : reached.activeDayCount >= find.unlock.days;
}

export function foundIds(reached: Reached): RiverFindId[] {
  return RIVER_FINDS.filter((find) => isFound(find, reached)).map((find) => find.id);
}

/** What it takes, in words: "Level 4" or "7 active days". */
export function unlockLabel(find: RiverFind): string {
  return "level" in find.unlock ? `Level ${find.unlock.level}` : `${find.unlock.days} active days`;
}
