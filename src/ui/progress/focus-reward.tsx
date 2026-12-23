"use client";
import Link from "next/link";
import { XP } from "@/shared/progress";
import styles from "./progress.module.css";
import { useProgress } from "./use-progress";

/** What this session adds to the river. Recording focus time stays a separate, explicit choice. */
export function FocusReward() {
  const { progress, preferences } = useProgress();
  if (!progress) return null;
  return (
    <p className={styles.reward}>
      {progress.todayXp > 0 ? (
        <>
          <strong>{progress.todayXp} XP</strong> gathered today.{" "}
        </>
      ) : null}
      {preferences?.focusCollectionEnabled ? (
        `Every five minutes on the timer adds ${XP.focusBlock} XP.`
      ) : (
        <>
          Focus time can add XP too, once you{" "}
          <Link href="/settings#progress-title">choose to record it</Link>.
        </>
      )}
    </p>
  );
}
