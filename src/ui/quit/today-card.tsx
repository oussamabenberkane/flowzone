"use client";

import Link from "next/link";
import type { QuitPlanView } from "@/shared/quit";
import { Sheet } from "@/ui/primitives";
import { CheckIn } from "./check-in";
import { headline } from "./quit-format";
import styles from "./quit.module.css";

/** Opens from the river on Today, unless the person switched it off on the Quit page. */
export function QuitTodaySheet({
  open,
  onClose,
  plans,
  today,
}: {
  open: boolean;
  onClose: () => void;
  plans: QuitPlanView[];
  today: string;
}) {
  return (
    <Sheet open={open} onClose={onClose} title="One day at a time" testId="quit-today-sheet">
      {plans.map((plan) => (
        <div key={plan.id} className={styles.todayPlan}>
          <Link href={`/quit/${plan.id}`}>{plan.label}</Link>
          <p>{headline(plan, today)}</p>
          <CheckIn plan={plan} today={today} />
        </div>
      ))}
      <Link href="/quit/urge" className="fz-button fz-button--line">
        Ride out an urge
      </Link>
    </Sheet>
  );
}
