"use client";
import Link from "next/link";
import styles from "./progress.module.css";
import { useProgress } from "./use-progress";

/** Current level and the way to the next one. Links to everything found so far. */
export function LevelMeter({ className = "" }: { className?: string }) {
  const { progress } = useProgress();
  if (!progress) return null;
  const { level, totalXp, levelStartXp, nextLevelXp } = progress;
  const share = (totalXp - levelStartXp) / (nextLevelXp - levelStartXp);
  return (
    <Link href="/today#finds" className={`${styles.meter} ${className}`} data-testid="level-meter">
      <span className={styles.badge} aria-hidden="true">
        {level}
      </span>
      <span className={styles.meterText}>
        <span className={styles.level}>Level {level}</span>
        <span className={styles.track} aria-hidden="true">
          <span style={{ transform: `scaleX(${share})` }} />
        </span>
        <span className={styles.toGo}>{nextLevelXp - totalXp} XP to go</span>
      </span>
    </Link>
  );
}
