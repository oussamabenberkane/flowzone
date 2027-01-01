"use client";
import { isFound, unlockLabel, visibleFinds, type RiverFind } from "@/shared/river-finds";
import type { ProgressSummary } from "@/shared/progress";
import { xpForLevel } from "@/shared/progress";
import { Button, LoadingLine, Sheet } from "@/ui/primitives";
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
export function FindsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Your rewards" testId="finds-sheet">
      <Finds />
    </Sheet>
  );
}

function Finds() {
  const { enabled, progress, quitFreeDays, failed, refresh } = useProgress();
  if (!enabled) return null;
  const all = visibleFinds(quitFreeDays);
  const reached = progress ? { ...progress, quitFreeDays: quitFreeDays ?? 0 } : null;
  const found = reached ? all.filter((find) => isFound(find, reached)) : [];
  const next = reached ? all.find((find) => !isFound(find, reached)) : undefined;
  return (
    <section className={styles.collection} aria-label="Rewards">
      {progress ? (
        <>
          <p className={styles.nextFind}>
            Level {progress.level}. {found.length} of {all.length} found.{" "}
            {next ? (
              <>
                Next: <strong>{next.name.toLowerCase()}</strong>,{" "}
                {distance(next, progress, quitFreeDays ?? 0)}.
              </>
            ) : null}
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
        </>
      ) : failed ? (
        <p>
          Your rewards could not load.{" "}
          <Button variant="line" small onClick={() => void refresh()}>
            Try again
          </Button>
        </p>
      ) : (
        <LoadingLine label="Loading your rewards…" />
      )}
    </section>
  );
}
