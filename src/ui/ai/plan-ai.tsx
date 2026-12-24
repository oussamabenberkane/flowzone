"use client";

/**
 * The `plan-day-proposal` slot: the AI picks three to five tasks, each with a reason, straight
 * into the card's selection. Nothing is saved until the person presses the card's main button. If
 * the AI cannot help, the card still works, and this says so in one calm line.
 */
import { useState } from "react";
import type { EnergyLevel } from "@/shared/views";
import { messageFor } from "@/ui/api/client";
import { Button, Notice } from "@/ui/primitives";
import { todayProposal, type TodayProposalView } from "./ai-api";
import { RESTING_COPY } from "./ai-copy";

export function PlanAiProposal({
  energy,
  onUse,
}: {
  /** The energy the person chose in the card, if any. */
  energy?: EnergyLevel;
  /** Puts these tasks in the selection, in this order. The person still confirms. */
  onUse: (items: TodayProposalView["items"]) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function ask() {
    setBusy(true);
    setProblem(null);
    try {
      const result = await todayProposal(energy);
      if (result.source === "ai" && result.items.length > 0) onUse(result.items);
      else
        setProblem(
          result.reason ? RESTING_COPY[result.reason] : "There aren't enough open tasks to rank.",
        );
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
        disabled={busy}
        onClick={() => void ask()}
        data-tip="Chooses three to five. You can still change them."
        data-testid="plan-ai-ask"
      >
        {busy ? "Thinking…" : "Pick for me"}
      </Button>
      {problem ? <Notice role="alert">{problem}</Notice> : null}
    </>
  );
}
