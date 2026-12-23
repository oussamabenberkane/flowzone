import Link from "next/link";
import styles from "./quit.module.css";

/** The one thing that has to be easy to find in a hard moment. */
export function UrgeBand({ planId }: { planId?: string }) {
  return (
    <section className={styles.band} aria-labelledby="urge-band-title">
      <div>
        <h2 id="urge-band-title">Feeling an urge?</h2>
        <p>It rises, peaks and passes. You only need to get through this one.</p>
      </div>
      <Link
        href={planId ? `/quit/urge?plan=${planId}` : "/quit/urge"}
        className="fz-button"
        data-testid="urge-button"
      >
        Ride it out
      </Link>
    </section>
  );
}
