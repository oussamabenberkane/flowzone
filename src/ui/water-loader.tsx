"use client";

/**
 * The paper boat, rocking on moving water, while a screen opens.
 *
 * Opening one screen can show several loaders one after another. Every loader takes its place in
 * the same cycle, counted from when the page opened, so a new one carries on where the last one
 * stopped instead of starting again.
 */
import { useLayoutEffect, useRef } from "react";
import { Boat } from "@/ui/river/boat";
import styles from "./water-loader.module.css";

/** Two wavelengths wider than its window, so the loop has no visible seam. */
const WAVE = `M-48 10${"q12-9 24 0t24 0".repeat(6)}`;

export function WaterLoader() {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    for (const animation of root.current?.getAnimations?.({ subtree: true }) ?? [])
      animation.startTime = 0;
  }, []);
  return (
    <div ref={root} className={styles.loader} aria-hidden="true">
      <svg className={styles.back} viewBox="0 0 144 20">
        <path d={WAVE} />
      </svg>
      <span className={styles.boat}>
        <Boat />
      </span>
      <svg className={styles.front} viewBox="0 0 144 20">
        <path d={WAVE} />
      </svg>
    </div>
  );
}
