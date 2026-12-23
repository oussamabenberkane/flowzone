"use client";
import Link from "next/link";
import { isFound, unlockLabel, visibleFinds, type RiverFind } from "@/shared/river-finds";
import type { ProgressSummary } from "@/shared/progress";
import { xpForLevel } from "@/shared/progress";
import { Button } from "@/ui/primitives";
import { FindTile } from "@/ui/river/finds";
import river from "@/ui/river/river.module.css";
import styles from "./progress.module.css";
import { useProgress } from "./use-progress";

function distance(find: RiverFind, progress: ProgressSummary, quitFreeDays: number): string {
  if ("level" in find.unlock) return `${xpForLevel(find.unlock.level) - progress.totalXp} XP away`;
  const [days, kind] =
    "days" in find.unlock
      ? [find.unlock.days - progress.activeDayCount, "active"]
      : [find.unlock.freeDays - quitFreeDays, "free"];
  return days === 1 ? `1 ${kind} day away` : `${days} ${kind} days away`;
}

/** Everything that can settle along the river, found or not. */
export function Collection() {
  const { enabled, progress, quitFreeDays, failed, refresh } = useProgress();
  if (!enabled) return null;
  const all = visibleFinds(quitFreeDays);
  const reached = progress ? { ...progress, quitFreeDays: quitFreeDays ?? 0 } : null;
  const found = reached ? all.filter((find) => isFound(find, reached)) : [];
  const next = reached ? all.find((find) => !isFound(find, reached)) : undefined;
  return (
    <section id="finds" className={styles.collection} aria-labelledby="finds-title">
      <div className={styles.collectionHead}>
        <h2 id="finds-title">Along your river</h2>
        {progress ? (
          <p>
            {found.length} of {all.length} found
          </p>
        ) : null}
      </div>
      {progress ? (
        <>
          <p className={styles.nextFind}>
            {next ? (
              <>
                Next is the <strong>{next.name.toLowerCase()}</strong>,{" "}
                {distance(next, progress, quitFreeDays ?? 0)}.
              </>
            ) : (
              "You have found everything. Your level keeps counting."
            )}
          </p>
          <ul className={`${styles.tiles} ${river.palette}`} data-night="true">
            {all.map((find) => {
              const has = found.includes(find);
              return (
                <li key={find.id} data-found={has}>
                  <FindTile id={find.id} />
                  <span className={styles.findName}>{find.name}</span>
                  <span className={styles.findState}>{has ? "Found" : unlockLabel(find)}</span>
                </li>
              );
            })}
          </ul>
          <p className={styles.footnote}>
            {progress.activeDayCount === 1
              ? "1 active day so far. "
              : `${progress.activeDayCount} active days so far. `}
            Nothing here resets or expires. <Link href="/settings#progress-title">Settings</Link>
          </p>
        </>
      ) : failed ? (
        <p>
          Your finds could not load.{" "}
          <Button variant="line" small onClick={() => void refresh()}>
            Try again
          </Button>
        </p>
      ) : (
        <p className="fz-muted">Loading your finds…</p>
      )}
    </section>
  );
}
