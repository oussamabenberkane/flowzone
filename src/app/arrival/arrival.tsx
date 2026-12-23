"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Link from "next/link";
import styles from "./water.module.css";
import { WaterLoader } from "@/ui/water-loader";

export function Arrival() {
  const router = useRouter();
  useEffect(() => {
    router.prefetch("/today");
    router.replace("/today");
  }, [router]);

  return (
    <main className={styles.arrival}>
      <WaterLoader />
      <h1>FlowZone</h1>
      <p role="status">Opening your Today view…</p>
      <Link href="/today" replace className="fz-button">
        Go to Today
      </Link>
    </main>
  );
}
