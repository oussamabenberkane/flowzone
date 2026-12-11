"use client";

import { useState } from "react";
import { Button, Notice, Sheet } from "@/ui/primitives";
import { messageFor } from "@/ui/api/client";
import type { ExperiencePreset } from "./contracts";
import { ExperiencePreview } from "./experience-preview";

/** Host saves preferences through 02's adapter; optional AI continues to existing consent UI. */
export function WorkspaceOnboarding({
  open,
  onChoose,
  onSkip,
  onAiChoices,
}: {
  open: boolean;
  onChoose: (preset: ExperiencePreset) => Promise<void>;
  onSkip: () => void;
  onAiChoices: () => void;
}) {
  const [preset, setPreset] = useState<ExperiencePreset>("quiet");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  async function choose() {
    setBusy(true);
    setProblem(null);
    try {
      await onChoose(preset);
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Sheet open={open} title="A little room for today" onClose={onSkip}>
      <p>
        Capture a task, choose a few for Today, and take them one at a time. You can change the
        river in Settings whenever you like.
      </p>
      <ExperiencePreview value={preset} onChange={setPreset} />
      {problem ? <Notice role="alert">{problem}</Notice> : null}
      <div className="fz-sheet-foot">
        <Button variant="quiet" onClick={onSkip}>
          Skip for now
        </Button>
        <Button disabled={busy} onClick={() => void choose()}>
          {busy ? "Saving…" : "Use this river"}
        </Button>
      </div>
      <Button variant="line" onClick={onAiChoices}>
        Explore optional AI choices
      </Button>
    </Sheet>
  );
}
