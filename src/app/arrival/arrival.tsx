"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Link from "next/link";
import styles from "./water.module.css";

export function Arrival() {
  const router = useRouter();
  useEffect(() => {
    router.prefetch("/today");
    router.replace("/today");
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
      <Link href="/today" replace className="fz-button">
        Go to Today
      </Link>
    </main>
  );
}
