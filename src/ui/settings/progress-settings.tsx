"use client";

import { useState } from "react";
import { XP } from "@/shared/progress";
import { messageFor } from "@/ui/api/client";
import { WORKSPACE_PREFERENCES_KEY, workspacePreferencesAdapter } from "@/ui/api/workspace";
import { useQuery } from "@/ui/data/query";
import { LoadingLine, Notice, ToggleField } from "@/ui/primitives";

export function ProgressSettings() {
  const query = useQuery(WORKSPACE_PREFERENCES_KEY, workspacePreferencesAdapter.load);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const preferences = query.data;
  async function change(key: "progressionEnabled" | "focusCollectionEnabled", checked: boolean) {
    if (!preferences || busy) return;
    setBusy(true);
    setProblem(null);
    try {
      await workspacePreferencesAdapter.save({ ...preferences, [key]: checked });
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="fz-section" aria-labelledby="progress-title">
      <h2 id="progress-title">Progress</h2>
      {!preferences ? (
        <LoadingLine label="Checking progress choices…" />
      ) : (
        <div className="fz-stack" aria-busy={busy}>
          <ToggleField
            label="Levels, XP and finds"
            hint={`A finished task adds ${XP.task} XP, the first of the day ${XP.firstOfDay} more. Up to ${XP.dailyMax} XP a day. Nothing you earn is ever lost, also when this is off.`}
            checked={preferences.progressionEnabled}
            disabled={busy}
            onChange={(checked) => void change("progressionEnabled", checked)}
          />
          <ToggleField
            label="Earn XP for focus time"
            note="Saves which task you focused on and for how long."
            hint={`Every five focus minutes add ${XP.focusBlock} XP.`}
            checked={preferences.focusCollectionEnabled}
            disabled={busy}
            onChange={(checked) => void change("focusCollectionEnabled", checked)}
          />
        </div>
      )}
      {problem ? <Notice role="alert">{problem}</Notice> : null}
    </section>
  );
}
