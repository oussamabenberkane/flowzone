import type { WorkspacePreferences } from "@/ui/workspace/contracts";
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
