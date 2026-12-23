"use client";

import { useState } from "react";
import { XP } from "@/shared/progress";
import { messageFor } from "@/ui/api/client";
import { WORKSPACE_PREFERENCES_KEY, workspacePreferencesAdapter } from "@/ui/api/workspace";
import { useQuery } from "@/ui/data/query";
import { LoadingLine, Notice } from "@/ui/primitives";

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
      <h2 id="progress-title">River progress</h2>
      <p className="fz-muted">
        Finished tasks and focus time gather XP. Levels bring new life to your river.
      </p>
      {!preferences ? (
        <LoadingLine label="Checking progress choices…" />
      ) : (
        <div className="fz-stack" aria-busy={busy}>
          <label className="fz-check">
            <input
              type="checkbox"
              checked={preferences.progressionEnabled}
              disabled={busy}
              onChange={(event) => void change("progressionEnabled", event.target.checked)}
            />
            Show levels, XP and river finds
          </label>
          <label className="fz-check">
            <input
              type="checkbox"
              checked={preferences.focusCollectionEnabled}
              disabled={busy}
              onChange={(event) => void change("focusCollectionEnabled", event.target.checked)}
            />
            Record focus time so it earns XP
          </label>
          <p className="fz-muted">
            Each finished task adds {XP.task} XP, and the first one of the day adds {XP.firstOfDay}{" "}
            more. Every five recorded focus minutes add {XP.focusBlock} XP. One day can add up to{" "}
            {XP.dailyMax} XP. Days off cost nothing: levels, XP and finds never reset. Switching
            this off pauses new XP and keeps what you have. Recording focus time saves which task
            you focused on and for how long.
          </p>
        </div>
      )}
      {problem ? <Notice role="alert">{problem}</Notice> : null}
    </section>
  );
}
