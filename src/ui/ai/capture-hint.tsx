"use client";

/**
 * The `quick-add-assist` slot: an optional, second reading of the capture text by the AI. The
 * deterministic reading always works. This only runs when the person asks for it, so it never
 * spends the daily allowance by itself. The reading fills the details, which the person can still
 * correct before saving.
 */
import { useState } from "react";
import type { QuickAddView } from "@/shared/views";
import { messageFor } from "@/ui/api/client";
import { Button, Notice } from "@/ui/primitives";
import { parseCapture } from "./ai-api";
import { RESTING_COPY } from "./ai-copy";

export function CaptureHint({
  text,
  onUse,
}: {
  /** The text on screen. The hint is remounted when it changes, so a stale reading never shows. */
  text: string;
  onUse: (parsed: QuickAddView) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function readAgain() {
    setBusy(true);
    setProblem(null);
    try {
      const result = await parseCapture(text);
      if (result.source === "ai" && result.parsed) onUse(result.parsed);
      else setProblem(result.reason ? RESTING_COPY[result.reason] : "Nothing more to read in it.");
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        variant="line"
        small
        disabled={busy || text.trim().length === 0}
        onClick={() => void readAgain()}
        data-tip="The assistant fills in the details for you to check."
        data-testid="capture-hint-ask"
      >
        {busy ? "Reading…" : "Read it for me"}
      </Button>
      {problem ? <Notice role="alert">{problem}</Notice> : null}
    </>
  );
}
