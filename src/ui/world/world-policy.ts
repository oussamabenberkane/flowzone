import type { WorldSnapshot, WorkspacePreferences } from "@/ui/workspace/contracts";
export type Quality = WorldSnapshot["quality"];
const tiers: Quality[] = ["still", "low", "balanced", "expressive"];
/** Only downgrade; 90 slow samples avoid oscillation. Reset only on explicit preference change. */
export function downgrade(quality: Quality, slowFrames: number): Quality {
  return slowFrames >= 90 ? tiers[Math.max(0, tiers.indexOf(quality) - 1)] : quality;
}
export function worldLight(
  mode: WorkspacePreferences["lightMode"],
  timeZone: string,
  now = new Date(),
): "day" | "night" {
  if (mode !== "auto") return mode;
  try {
    const hour = Number(
      new Intl.DateTimeFormat("en", { timeZone, hour: "2-digit", hourCycle: "h23" }).format(now),
    );
    return hour >= 7 && hour < 19 ? "day" : "night";
  } catch {
    return "night";
  }
}
export function effectiveQuality(quality: Quality, reduced: boolean, quiet: boolean): Quality {
  if (reduced) return "still";
  return quiet && tiers.indexOf(quality) > 1 ? "low" : quality;
}
