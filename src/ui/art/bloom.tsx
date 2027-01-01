import river from "@/ui/river/river.module.css";
import styles from "./art.module.css";

/** How long the moment after finishing something lasts. Nothing waits for it and it needs no tap. */
export const BLOOM_MS = 900;

/** A lotus opens on spreading rings: something is done. It stands still when motion is reduced. */
export function Bloom() {
  return (
    <svg
      className={`${river.palette} ${styles.bloom}`}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      <g className={styles.rings} fill="none" stroke="var(--world-accent)" strokeWidth="1.6">
        <ellipse cx="24" cy="34" rx="20" ry="8" />
        <ellipse cx="24" cy="34" rx="20" ry="8" />
      </g>
      <g className={styles.petals}>
        <path d="M24 36C10 36 4 28 4 22c9 0 16 5 20 14Z" fill="var(--world-ember)" />
        <path d="M24 36c14 0 20-8 20-14-9 0-16 5-20 14Z" fill="var(--world-ember)" />
        <path d="M24 36C14 32 11 21 13 14c7 4 11 12 11 22Z" fill="var(--world-petal)" />
        <path d="M24 36c10-4 13-15 11-22-7 4-11 12-11 22Z" fill="var(--world-petal)" />
        <path d="M24 37c-7-7-7-19 0-27 7 8 7 20 0 27Z" fill="var(--world-foam)" />
        <circle cx="24" cy="30" r="3.4" fill="var(--world-glow)" />
      </g>
    </svg>
  );
}
