"use client";
import { useState } from "react";
import { FindsSheet } from "./collection";
import styles from "./progress.module.css";
import { useProgress } from "./use-progress";

/** Current level and the way to the next one. Opens everything found so far. */
export function LevelMeter({ className = "" }: { className?: string }) {
  const { progress } = useProgress();
  const [open, setOpen] = useState(false);
  if (!progress) return null;
  const { level, totalXp, levelStartXp, nextLevelXp } = progress;
  const share = (totalXp - levelStartXp) / (nextLevelXp - levelStartXp);
  const toGo = `${nextLevelXp - totalXp} XP to level ${level + 1}`;
  return (
    <>
      <button
        type="button"
        className={`${styles.meter} ${className}`}
        aria-label={`Level ${level}, ${toGo}`}
        data-tip={toGo}
        data-testid="level-meter"
        onClick={() => setOpen(true)}
      >
        <span className={styles.badge} aria-hidden="true">
          {level}
        </span>
        <span className={styles.meterText}>
          <span className={styles.level}>Level {level}</span>
          <span className={styles.track} aria-hidden="true">
            <span style={{ transform: `scaleX(${share})` }} />
          </span>
        </span>
      </button>
      <FindsSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}
