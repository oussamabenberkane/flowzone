import type { QuitPlanView } from "@/shared/quit";
import { dayLabel } from "@/ui/format";

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count.toLocaleString("en")} ${count === 1 ? one : many}`;

/** The one number that matters, as a sentence. It only ever grows. */
export function totalLabel(plan: QuitPlanView): string {
  return plan.goal === "quit"
    ? plural(plan.freeDays, "free day")
    : `${plural(plan.freeDays, "day")} within your limit`;
}

export function headline(plan: QuitPlanView, today: string): string {
  if (plan.freeDays > 0) return `${totalLabel(plan)} so far`;
  if (plan.startDate > today) return `Starts ${dayLabel(plan.startDate, today)}`;
  if (plan.slipToday) return "Tomorrow is a new day to add";
  return plan.goal === "quit"
    ? "Your first free day is under way"
    : "Your first day within your limit is under way";
}

export function goalLabel(plan: QuitPlanView): string {
  if (plan.goal === "quit") return "Quitting fully";
  return `Cutting down to ${amountLabel(plan.limitAmount ?? 0, plan)} a ${plan.limitPeriod}`;
}

export const amountLabel = (amount: number, plan: Pick<QuitPlanView, "limitUnit">) =>
  `${amount.toLocaleString("en", { maximumFractionDigits: 1 })} ${plan.limitUnit}`;

export function moneyLabel(cents: number, currency: string): string {
  return (cents / 100).toLocaleString("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  });
}

export function timeLabel(minutes: number): string {
  if (minutes < 60) return plural(minutes, "minute");
  const hours = Math.round(minutes / 60);
  return hours < 72 ? plural(hours, "hour") : `${plural(Math.round(hours / 24), "day")} of time`;
}

/** "£86 not spent and 12 hours back", or null while there is nothing to show yet. */
export function regainedLabel(plan: QuitPlanView): string | null {
  const parts = [
    plan.currency && plan.savedCents >= 100
      ? `${moneyLabel(plan.savedCents, plan.currency)} not spent`
      : null,
    plan.savedMinutes >= 1 ? `${timeLabel(plan.savedMinutes)} back` : null,
  ].filter((part) => part !== null);
  return parts.length > 0 ? parts.join(" and ") : null;
}
