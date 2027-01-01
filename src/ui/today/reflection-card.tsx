"use client";

/**
 * The end-of-day reflection: an optional invitation to write a line, or only to tap the weather of
 * the day, right in the card. It is offered from the evening on (REFLECTION_START_HOUR, account-local time), only when nothing has been
 * written about today yet (a thought parked on a task does not count), and it can always be
 * skipped for the day.
 *
 * The extension point `reflection-prompt` wraps the wording, so an AI-worded prompt can
 * replace the plain one. The plain wording is the fallback.
 */
import { useEffect, useState } from "react";
import { ReflectionPromptText } from "@/ui/ai/reflection-prompt";
import { useAi } from "@/ui/ai/use-ai";
import { listEntries } from "@/ui/api/resources";
import { useQuery } from "@/ui/data/query";
import { ExtensionSlot } from "@/ui/extensions/slots";
import { EntryComposer } from "@/ui/journal/entry-composer";
import { useEntryDraft } from "@/ui/journal/use-entry-draft";
import { Weather } from "@/ui/art/pictures";
import { Button, Sheet } from "@/ui/primitives";
import { markReflectionSkipped, reflectionSkippedFor } from "./device-prefs";
import { reflectionEligible } from "./planning";

const PLAIN_REFLECTION = "A line or two is plenty.";

/** Whether to offer it now, and how to put it away until tomorrow. */
export function useReflectionDue(today: string, timeZone: string) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const [hidden, setHidden] = useState(false);
  const eligible =
    reflectionEligible(now, timeZone, today) && !hidden && !reflectionSkippedFor(today);
  // Only ask the server once it might be offered, and only for today's date.
  const existing = useQuery(eligible ? `entries:journal:${today}` : null, () =>
    listEntries({ from: today, to: today, limit: 50 }),
  );
  return {
    due:
      eligible &&
      existing.status === "ready" &&
      !existing.data?.entries.some((entry) => entry.taskId === null),
    skip() {
      markReflectionSkipped(today);
      setHidden(true);
    },
  };
}

export function ReflectionSheet({
  open,
  onClose,
  onSkip,
  today,
}: {
  open: boolean;
  onClose: () => void;
  onSkip: () => void;
  today: string;
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="How was today?"
      figure={<Weather mood="sun" />}
      startTyping={false}
      testId="reflection-sheet"
    >
      <Reflection today={today} onDone={onClose} onSkip={onSkip} />
    </Sheet>
  );
}

function Reflection({
  today,
  onDone,
  onSkip,
}: {
  today: string;
  onDone: () => void;
  onSkip: () => void;
}) {
  const ai = useAi();
  const draft = useEntryDraft(null, { entryDate: today });
  return (
    <>
      <EntryComposer
        draft={draft}
        onDone={onDone}
        label={
          <ExtensionSlot name="reflection-prompt" fallback={PLAIN_REFLECTION}>
            {ai.features ? (
              <ReflectionPromptText today={today} plain={PLAIN_REFLECTION} />
            ) : undefined}
          </ExtensionSlot>
        }
      />
      {draft.id === null ? (
        <Button variant="quiet" onClick={onSkip}>
          Skip for today
        </Button>
      ) : null}
    </>
  );
}
