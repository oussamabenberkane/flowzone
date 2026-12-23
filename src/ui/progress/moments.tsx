"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ProgressSummary } from "@/shared/progress";
import { RIVER_FINDS, type RiverFindId } from "@/shared/river-finds";
import { Button } from "@/ui/primitives";
import { FindTile } from "@/ui/river/finds";
import river from "@/ui/river/river.module.css";
import styles from "./progress.module.css";
import { useProgress } from "./use-progress";

interface Seen {
  progress: ProgressSummary;
  finds: readonly RiverFindId[];
}
interface Growth {
  level: number;
  leveled: boolean;
  finds: RiverFindId[];
}

const GAIN_MS = 2600;

/**
 * Says what was just gathered, on whichever screen it happened. Experience shows briefly and
 * leaves; a new level or find stays until closed. Neither takes focus or covers the page.
 */
export function ProgressMoments({ onToday }: { onToday: boolean }) {
  const { progress, finds } = useProgress();
  const [seen, setSeen] = useState<Seen | null>(null);
  const [gain, setGain] = useState<{ xp: number; at: number } | null>(null);
  const [growth, setGrowth] = useState<Growth | null>(null);

  // Compare with the previous reading while rendering; the first reading is only a baseline.
  if (progress && progress !== seen?.progress) {
    setSeen({ progress, finds });
    if (seen && progress.totalXp > seen.progress.totalXp) {
      setGain({ xp: progress.totalXp - seen.progress.totalXp, at: progress.totalXp });
      const fresh = finds.filter((id) => !seen.finds.includes(id));
      const leveled = progress.level > seen.progress.level;
      if (leveled || fresh.length > 0) setGrowth({ level: progress.level, leveled, finds: fresh });
    }
  } else if (!progress && seen) {
    setSeen(null);
    setGain(null);
    setGrowth(null);
  }

  useEffect(() => {
    if (!gain) return;
    const timer = window.setTimeout(() => setGain(null), GAIN_MS);
    return () => window.clearTimeout(timer);
  }, [gain]);

  const names = growth
    ? RIVER_FINDS.filter((find) => growth.finds.includes(find.id)).map((find) => find.name)
    : [];
  return (
    <div className={styles.moments} role="status" aria-live="polite">
      {gain ? (
        <p key={gain.at} className={styles.gain} data-testid="xp-gain">
          +{gain.xp} XP
        </p>
      ) : null}
      {growth ? (
        <div className={styles.growth} data-testid="growth">
          {growth.finds.length > 0 ? (
            <div className={`${styles.growthArt} ${river.palette}`} data-night="true">
              {growth.finds.slice(0, 2).map((id) => (
                <FindTile key={id} id={id} />
              ))}
            </div>
          ) : null}
          <div className={styles.growthText}>
            <p className={styles.growthTitle}>
              {growth.leveled ? `Level ${growth.level}` : "New along your river"}
            </p>
            {names.length > 0 ? <p>{names.join(" and ")} found.</p> : null}
            <div className="fz-row">
              {names.length > 0 && !onToday ? (
                <Link
                  href="/today"
                  className="fz-button fz-button--small"
                  onClick={() => setGrowth(null)}
                >
                  See the river
                </Link>
              ) : null}
              <Button variant="line" small onClick={() => setGrowth(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
