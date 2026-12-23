"use client";
import Link from "next/link";
import { isFound, RIVER_FINDS, unlockLabel, type RiverFind } from "@/shared/river-finds";
import type { ProgressSummary } from "@/shared/progress";
import { xpForLevel } from "@/shared/progress";
import { Button } from "@/ui/primitives";
import { FindTile } from "@/ui/river/finds";
import river from "@/ui/river/river.module.css";
import styles from "./progress.module.css";
import { useProgress } from "./use-progress";

function distance(find: RiverFind, progress: ProgressSummary): string {
  if ("level" in find.unlock) return `${xpForLevel(find.unlock.level) - progress.totalXp} XP away`;
  const days = find.unlock.days - progress.activeDayCount;
  return days === 1 ? "1 active day away" : `${days} active days away`;
}

/** Everything that can settle along the river, found or not. */
export function Collection() {
  const { enabled, progress, failed, refresh } = useProgress();
  if (!enabled) return null;
  const found = progress ? RIVER_FINDS.filter((find) => isFound(find, progress)) : [];
  const next = progress ? RIVER_FINDS.find((find) => !isFound(find, progress)) : undefined;
  return (
    <section id="finds" className={styles.collection} aria-labelledby="finds-title">
      <div className={styles.collectionHead}>
        <h2 id="finds-title">Along your river</h2>
        {progress ? (
          <p>
            {found.length} of {RIVER_FINDS.length} found
          </p>
        ) : null}
      </div>
      {progress ? (
        <>
          <p className={styles.nextFind}>
            {next ? (
              <>
                Next is the <strong>{next.name.toLowerCase()}</strong>, {distance(next, progress)}.
              </>
            ) : (
              "You have found everything. Your level keeps counting."
            )}
          </p>
          <ul className={`${styles.tiles} ${river.palette}`} data-night="true">
            {RIVER_FINDS.map((find) => {
              const has = isFound(find, progress);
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
