"use client";

import Link from "next/link";
import { CheckIn } from "./check-in";
import { useQuitOverview } from "./quit-api";
import { headline } from "./quit-format";
import styles from "./quit.module.css";

/** On Today once a plan exists, unless the person switched it off on the Quit page. */
export function QuitTodayCard() {
  const view = useQuitOverview().data;
  const active = view?.plans.filter((plan) => plan.status === "active") ?? [];
  if (!view || active.length === 0 || !view.settings.showOnToday) return null;
  return (
    <section
      className={`fz-section ${styles.today}`}
      aria-labelledby="quit-today-title"
      data-testid="quit-today"
    >
      <h2 id="quit-today-title">One day at a time</h2>
      {active.map((plan) => (
        <div key={plan.id} className={styles.todayPlan}>
          <Link href={`/quit/${plan.id}`}>{plan.label}</Link>
          <p>{headline(plan, view.today)}</p>
          <CheckIn plan={plan} today={view.today} />
        </div>
      ))}
      <Link href="/quit/urge" className="fz-button fz-button--small">
        Ride out an urge
      </Link>
    </section>
  );
}
