"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import styles from "./water.module.css";

export function Arrival() {
  const router = useRouter();
  useEffect(() => {
    router.prefetch("/today");
    // Give the water a moment after sign-in while Today starts loading.
    const timer = window.setTimeout(() => router.replace("/today"), 3000);
    return () => window.clearTimeout(timer);
  }, [router]);

  return (
    <main className={styles.arrival}>
      <div className={styles.water} aria-hidden="true">
        <div className={styles.pool}>
          <i className={styles.ripple} />
          <i className={styles.ripple} />
        </div>
        <span className={styles.drop} />
      </div>
      <h1>FlowZone</h1>
      <p role="status">Opening your Today view…</p>
    </main>
  );
}
