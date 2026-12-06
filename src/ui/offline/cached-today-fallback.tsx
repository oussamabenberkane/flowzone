"use client";

import { useEffect, useState } from "react";
import type { TodaySnapshot } from "@/ui/offline/snapshot";
import { loadTodaySnapshot } from "@/ui/offline/snapshot";
import { localTimeLabel, longDate } from "@/ui/format";
import { Button, LoadingLine, Notice } from "@/ui/primitives";

/** A narrow, read-only escape hatch when the session store or database is unavailable. */
export function CachedTodayFallback() {
  const [snapshot, setSnapshot] = useState<TodaySnapshot | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    void loadTodaySnapshot().then((saved) => {
      if (active) setSnapshot(saved ?? null);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="fz-main" id="main" tabIndex={-1}>
      <div className="fz-stream-enter">
        <h1>Today</h1>
        <Notice role="status">
          FlowZone can&apos;t reach your saved data right now. You can view your last saved Today;
          changes will be available when the connection returns.
        </Notice>

        {snapshot === undefined ? (
          <LoadingLine label="Looking for your saved Today…" />
        ) : snapshot ? (
          <>
            <p className="fz-muted">
              Saved {localTimeLabel(snapshot.savedAt)} · {longDate(snapshot.today.date)} · read-only
            </p>
            <section className="fz-section">
              <h2>For today</h2>
              {snapshot.today.plan.tasks.length ? (
                <ul className="fz-list">
                  {snapshot.today.plan.tasks.map((task) => (
                    <li className="fz-card" key={task.id}>
                      {task.title}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="fz-muted">Nothing was planned in the saved copy.</p>
              )}
            </section>
            {snapshot.freshLook.items.length ? (
              <section className="fz-section">
                <h2>A few things to revisit</h2>
                <ul className="fz-list">
                  {snapshot.freshLook.items.slice(0, 3).map(({ task }) => (
                    <li className="fz-card" key={task.id}>
                      {task.title}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </>
        ) : (
          <p className="fz-muted">There isn&apos;t a saved copy on this device yet.</p>
        )}

        <Button variant="line" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </div>
    </main>
  );
}
