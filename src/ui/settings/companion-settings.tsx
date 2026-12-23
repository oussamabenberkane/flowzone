"use client";

import { useState } from "react";
import { workspacePreferencesAdapter, WORKSPACE_PREFERENCES_KEY } from "@/ui/api/workspace";
import { messageFor } from "@/ui/api/client";
import { useQuery, setQueryData } from "@/ui/data/query";
import { LoadingLine, Notice } from "@/ui/primitives";
import type { WorkspacePreferences } from "@/ui/workspace/contracts";
import styles from "./settings.module.css";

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

  return (
    <section className="fz-section" id="companion" aria-labelledby="companion-title">
      <h2 id="companion-title">Companion</h2>
      <p className="fz-muted">
        Choose its appearance. When interactive, every form opens the same Ask FlowZone
        conversation. A decorative guide cannot open chat.
      </p>
      {!preferences ? (
        <LoadingLine label="Checking companion choices…" />
      ) : (
        <div className={styles.fields} aria-busy={busy}>
          <fieldset className={styles.choiceGroup} disabled={busy}>
            <legend>Appearance</legend>
            {forms.map(([value, label]) => (
              <label key={value} className={styles.choice}>
                <input
                  type="radio"
                  name="companion-form"
                  checked={preferences.companion.form === value}
                  onChange={() =>
                    void save((current) => ({
                      ...current,
                      companion: { ...current.companion, form: value },
                    }))
                  }
                />
                {label}
              </label>
            ))}
          </fieldset>
          <label className={styles.choice}>
            <input
              type="checkbox"
              disabled={busy}
              checked={preferences.companion.visible}
              onChange={(event) => {
                const visible = event.target.checked;
                void save((current) => ({
                  ...current,
                  companion: { ...current.companion, visible },
                }));
              }}
            />
            Show companion
          </label>
          <label className={styles.choice}>
            <input
              type="checkbox"
              disabled={busy}
              checked={preferences.companion.decorativeOnly}
              onChange={(event) => {
                const decorativeOnly = event.target.checked;
                void save((current) => ({
                  ...current,
                  companion: { ...current.companion, decorativeOnly },
                }));
              }}
            />
            Decorative guide only
          </label>
          <p className="fz-muted">
            If AI is off, the companion appears only as a decorative guide when you choose that
            option.
          </p>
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
      <p className="fz-muted">
        Suggestions pause during focus, writing, and quiet hours. Turn them off here whenever you
        want.
      </p>
      {!preferences ? (
        <LoadingLine label="Checking suggestion choices…" />
      ) : (
        <div className={styles.fields} aria-busy={busy}>
          <label className={styles.selectLabel}>
            Suggestions
            <select
              disabled={busy}
              value={preferences.proactivity}
              onChange={(event) => {
                const value = event.target.value as WorkspacePreferences["proactivity"];
                void save((current) => ({ ...current, proactivity: value }));
              }}
            >
              <option value="off">Off</option>
              <option value="on-request">Only when I ask</option>
              <option value="occasional">Occasional · at most one per active day</option>
              <option value="contextual">Contextual · at most three per active day</option>
            </select>
          </label>
          <label className={styles.selectLabel}>
            Before AI changes something
            <select
              disabled={busy}
              value={preferences.autonomy}
              onChange={(event) => {
                const value = event.target.value as WorkspacePreferences["autonomy"];
                void save((current) => ({ ...current, autonomy: value }));
              }}
            >
              <option value="standard">Small changes can apply with Undo</option>
              <option value="approval-first">Ask before every change</option>
            </select>
          </label>
          <p className="fz-muted">
            Deletes, journal changes, and larger changes always wait for your approval.
          </p>
        </div>
      )}
      {problem ? <Notice role="alert">{problem}</Notice> : null}
    </section>
  );
}
