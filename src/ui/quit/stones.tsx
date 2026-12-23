import { QUIT_MILESTONES, nextMilestone } from "@/shared/quit";
import styles from "./quit.module.css";

/**
 * The path: one stone for every free day, and outlined places up to the next marker. A stone that
 * is laid stays. Days that were not added leave no gap, because there is nothing to point at.
 */
export function Stones({ days, small = false }: { days: number; small?: boolean }) {
  const next = nextMilestone(days);
  // Only the stretch being walked is drawn, so a long total stays readable.
  const from =
    next > 365
      ? Math.max(365, next - 100)
      : (QUIT_MILESTONES.findLast((mark) => mark <= days) ?? 0);
  const start = days < 14 ? 0 : from;
  return (
    <div className={styles.path} data-small={small || next - start > 40}>
      <div className={styles.stones} aria-hidden="true">
        {Array.from({ length: next - start }, (_, index) => (
          <span key={index} data-laid={index < days - start} data-cut={index % 5} />
        ))}
      </div>
      <p>
        {next - days === 1 ? "1 more day" : `${next - days} more days`} to reach {next}
        {start > 0 ? `. ${start} are already behind this stretch.` : "."}
      </p>
    </div>
  );
}
