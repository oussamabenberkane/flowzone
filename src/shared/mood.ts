/**
 * How a day felt, as weather. Always optional. Plain constants with no imports, because the database
 * schema (loaded by drizzle-kit in plain Node) reads them too.
 */
export const MOODS = ["sun", "cloud", "rain", "storm"] as const;
export type Mood = (typeof MOODS)[number];

export const MOOD_LABEL: Record<Mood, string> = {
  sun: "Sunny",
  cloud: "Cloudy",
  rain: "Rainy",
  storm: "Stormy",
};
