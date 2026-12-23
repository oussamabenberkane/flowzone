"use client";

/**
 * The end-of-day reflection: an optional, in-app invitation to write a short journal entry.
 * It appears from the evening on (REFLECTION_START_HOUR, account-local time), only
 * when nothing has been written about today yet (a thought parked on a task does not count), and it is always skippable for the day.
 *
 * Owner decision: the default start time is 19:00 account-local time. Change REFLECTION_START_HOUR.
 *
 * The extension point `reflection-prompt` wraps the wording, so an AI-worded prompt can
 * replace the plain one. The plain wording is the fallback.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { listEntries } from "@/ui/api/resources";
import { useQuery } from "@/ui/data/query";
import { ExtensionSlot } from "@/ui/extensions/slots";
import { Button } from "@/ui/primitives";
import { ReflectionPromptText } from "@/ui/ai/reflection-prompt";
import { useAi } from "@/ui/ai/use-ai";
import { markReflectionSkipped, reflectionSkippedFor } from "./device-prefs";

import { reflectionEligible } from "./planning";
export { REFLECTION_START_HOUR } from "./planning";

const PLAIN_REFLECTION = "A line or two is plenty. Or skip it. Either is fine.";

export function ReflectionCard({ today, timeZone }: { today: string | null; timeZone: string }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const evening = today !== null && reflectionEligible(now, timeZone, today);
  const [hidden, setHidden] = useState(false);
  const ai = useAi();
  const eligible = today !== null && evening && !hidden && !reflectionSkippedFor(today);

  // Only ask the server once the card might show, and only for today's date.
  const existing = useQuery(eligible && today ? `entries:journal:${today}` : null, () =>
    listEntries({ from: today ?? undefined, to: today ?? undefined, limit: 50 }),
  );

  if (!eligible || !today) return null;
  if (existing.status !== "ready") return null;
  if (existing.data?.entries.some((entry) => entry.taskId === null)) return null;

  return (
    <section
      className="fz-card fz-section"
      aria-labelledby="reflection-title"
      data-testid="reflection-card"
    >
      <h2 id="reflection-title">A moment for the day?</h2>
      <ExtensionSlot
        name="reflection-prompt"
        fallback={<p className="fz-muted">{PLAIN_REFLECTION}</p>}
      >
        {ai.features ? <ReflectionPromptText today={today} plain={PLAIN_REFLECTION} /> : undefined}
      </ExtensionSlot>
      <div className="fz-row" style={{ marginTop: "var(--space-3)" }}>
        <Link href={`/journal/new?date=${today}`} className="fz-button fz-button--small">
          Write a few lines
        </Link>
        <Button
          variant="quiet"
          small
          onClick={() => {
            markReflectionSkipped(today);
            setHidden(true);
          }}
        >
          Skip for today
        </Button>
      </div>
    </section>
  );
}
