import styles from "./river.module.css";

/** A paper boat. It marks how far along today's plan you are. */
export function Boat() {
  return (
    <svg className={styles.boat} viewBox="0 0 64 52" aria-hidden="true" focusable="false">
      <ellipse cx="32" cy="45" rx="29" ry="5" fill="var(--world-deep)" opacity=".7" />
      <path d="M32 4 47 31H17Z" fill="var(--boat-sail, #f6f1e4)" />
      <path d="M32 4v27H17Z" fill="var(--boat-sail-shade, #dcd6c4)" />
      <path d="M3 25 18 44h28l15-19-14 6H17Z" fill="var(--boat-hull, #fffaf0)" />
      <path d="M3 25 18 44h14V31H17Z" fill="var(--boat-hull-shade, #e8e1cf)" />
    </svg>
  );
}
