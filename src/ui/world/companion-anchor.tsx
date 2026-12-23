"use client";
import type { CompanionAnchorProps } from "@/ui/workspace/contracts";
import styles from "./companion.module.css";
/** Static forms, equal capabilities; 06 supplies the conventional assistant callback. */
export function CompanionAnchor({
  form,
  position,
  onOpen,
  onDismiss,
  decorative = false,
}: CompanionAnchorProps & { decorative?: boolean }) {
  const figure = (
    <>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        {form === "water-spirit" ? (
          <>
            <path
              d="M32 5C23 22 9 26 12 42c2 22 39 22 41 0C55 27 40 21 32 5Z"
              fill="currentColor"
            />
            <path
              d="M25 41h2m11 0h2"
              stroke="var(--surface)"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </>
        ) : form === "otter" ? (
          <>
            <ellipse cx="32" cy="40" rx="23" ry="17" fill="currentColor" />
            <circle cx="18" cy="20" r="7" fill="currentColor" />
            <circle cx="45" cy="20" r="7" fill="currentColor" />
            <ellipse cx="32" cy="29" rx="20" ry="17" fill="currentColor" />
            <path
              d="M23 27h2m14 0h2M30 36h4"
              stroke="var(--surface)"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <path
              d="M23 16V12a9 9 0 0 1 18 0v4M17 19h30l5 32H12Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path d="M25 28h14v17H25Z" fill="currentColor" />
          </>
        )}
      </svg>
      <span>{decorative ? "Companion" : "Ask for help"}</span>
    </>
  );
  return (
    <div className={styles.anchor} data-position={position}>
      {decorative ? (
        <div className={styles.open}>{figure}</div>
      ) : (
        <button type="button" className={styles.open} onClick={onOpen} aria-label="Open assistant">
          {figure}
        </button>
      )}
      <button type="button" className={styles.dismiss} onClick={onDismiss}>
        Hide companion
      </button>
    </div>
  );
}
