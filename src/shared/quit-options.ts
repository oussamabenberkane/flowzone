/**
 * The fixed lists behind quitting support. Plain constants with no imports, because the database
 * schema (loaded by drizzle-kit in plain Node) reads them too.
 */

export const QUIT_TYPES = [
  "smoking",
  "alcohol",
  "cannabis",
  "phone",
  "gaming",
  "gambling",
  "pornography",
  "sugar",
  "caffeine",
  "custom",
] as const;
export type QuitType = (typeof QUIT_TYPES)[number];

export const MOMENT_KINDS = ["urge", "slip", "use"] as const;
export type MomentKind = (typeof MOMENT_KINDS)[number];

/** `unit` is only a starting suggestion for a limit; the person can write their own. */
export const QUIT_TYPE_INFO: Record<QuitType, { name: string; unit: string }> = {
  smoking: { name: "Smoking or vaping", unit: "cigarettes" },
  alcohol: { name: "Alcohol", unit: "drinks" },
  cannabis: { name: "Cannabis", unit: "times" },
  phone: { name: "Social media or phone", unit: "minutes" },
  gaming: { name: "Gaming", unit: "minutes" },
  gambling: { name: "Gambling", unit: "times" },
  pornography: { name: "Pornography", unit: "times" },
  sugar: { name: "Sugar", unit: "sweet things" },
  caffeine: { name: "Caffeine", unit: "cups" },
  custom: { name: "Something else", unit: "times" },
};

export const TRIGGERS = {
  stress: "Stress",
  boredom: "Boredom",
  tired: "Being tired",
  lonely: "Feeling alone",
  sad: "Feeling low",
  angry: "Being angry",
  people: "Being with others",
  place: "A place",
  routine: "Part of my routine",
  celebration: "Celebrating",
  offered: "It was offered",
  unknown: "Not sure",
} as const;
export type Trigger = keyof typeof TRIGGERS;
export const TRIGGER_KEYS = Object.keys(TRIGGERS) as [Trigger, ...Trigger[]];

export const HELPED = {
  waiting: "Waiting it out",
  breathing: "Breathing",
  moving: "Moving or walking",
  water: "Water or a snack",
  hands: "Busy hands",
  person: "Talking to someone",
  leaving: "Leaving the place",
  reasons: "Reading my reasons",
} as const;
export type Helped = keyof typeof HELPED;
export const HELPED_KEYS = Object.keys(HELPED) as [Helped, ...Helped[]];
