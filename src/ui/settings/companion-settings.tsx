"use client";

import { useState } from "react";
import { workspacePreferencesAdapter, WORKSPACE_PREFERENCES_KEY } from "@/ui/api/workspace";
import { messageFor } from "@/ui/api/client";
import { useQuery, setQueryData } from "@/ui/data/query";
import { LoadingLine, Notice, SelectField, Tile, ToggleField } from "@/ui/primitives";
import type { WorkspacePreferences } from "@/ui/workspace/contracts";
import { CompanionFigure } from "@/ui/world/companion-figure";

const forms = [
  ["water-spirit", "Water spirit"],
  ["otter", "Otter"],
  ["lantern", "Lantern"],
] as const;

export function CompanionSettings() {
  const query = useQuery(WORKSPACE_PREFERENCES_KEY, workspacePreferencesAdapter.load);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const preferences = query.data;

  async function save(change: (current: WorkspacePreferences) => WorkspacePreferences) {
    if (!preferences || busy) return;
    setBusy(true);
    setProblem(null);
    try {
      const saved = await workspacePreferencesAdapter.save(change(preferences));
      setQueryData(WORKSPACE_PREFERENCES_KEY, () => saved);
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  const change = (companion: Partial<WorkspacePreferences["companion"]>) =>
    void save((current) => ({ ...current, companion: { ...current.companion, ...companion } }));

  return (
    <section className="fz-section" id="companion" aria-labelledby="companion-title">
      <h2 id="companion-title">Companion</h2>
      {!preferences ? (
        <LoadingLine label="Checking companion choices…" />
      ) : (
        <div className="fz-stack" aria-busy={busy}>
          <div className="fz-tiles fz-tiles--small" role="group" aria-label="Its shape">
            {forms.map(([value, label]) => (
              <Tile
                key={value}
                icon={<CompanionFigure form={value} />}
                label={label}
                disabled={busy}
                aria-pressed={preferences.companion.form === value}
                onClick={() => change({ form: value })}
              />
            ))}
          </div>
          <ToggleField
            label="Show it on Today"
            hint="Tap it to ask FlowZone for help. This needs AI to be on."
            disabled={busy}
            checked={preferences.companion.visible}
            onChange={(visible) => change({ visible })}
          />
          <ToggleField
            label="Only for decoration"
            hint="It keeps you company and does nothing when tapped. This works without AI."
            disabled={busy}
            checked={preferences.companion.decorativeOnly}
            onChange={(decorativeOnly) => change({ decorativeOnly })}
          />
        </div>
      )}
      {problem ? <Notice role="alert">{problem}</Notice> : null}
    </section>
  );
}

export function AiBehaviorSettings() {
  const query = useQuery(WORKSPACE_PREFERENCES_KEY, workspacePreferencesAdapter.load);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const preferences = query.data;
  async function save(change: (current: WorkspacePreferences) => WorkspacePreferences) {
    if (!preferences || busy) return;
    setBusy(true);
    setProblem(null);
    try {
      const saved = await workspacePreferencesAdapter.save(change(preferences));
      setQueryData(WORKSPACE_PREFERENCES_KEY, () => saved);
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="fz-section" id="ai-behavior" aria-labelledby="ai-behavior-title">
      <h2 id="ai-behavior-title">Suggestions and approvals</h2>
      {!preferences ? (
        <LoadingLine label="Checking suggestion choices…" />
      ) : (
        <div className="fz-stack" aria-busy={busy}>
          <SelectField
            label="Suggestions"
            hint="They pause during focus, writing and quiet hours."
            disabled={busy}
            value={preferences.proactivity}
            onChange={(event) => {
              const value = event.target.value as WorkspacePreferences["proactivity"];
              void save((current) => ({ ...current, proactivity: value }));
            }}
          >
            <option value="off">Off</option>
            <option value="on-request">Only when I ask</option>
            <option value="occasional">Now and then, at most one a day</option>
            <option value="contextual">When they fit, at most three a day</option>
          </SelectField>
          <SelectField
            label="Before AI changes something"
            hint="Deletes, journal changes and larger changes always wait for your yes."
            disabled={busy}
            value={preferences.autonomy}
            onChange={(event) => {
              const value = event.target.value as WorkspacePreferences["autonomy"];
              void save((current) => ({ ...current, autonomy: value }));
            }}
          >
            <option value="standard">Small changes can apply, with Undo</option>
            <option value="approval-first">Ask before every change</option>
          </SelectField>
        </div>
      )}
      {problem ? <Notice role="alert">{problem}</Notice> : null}
    </section>
  );
}
