"use client";

/**
 * The writing box. It saves itself, so there is no Save button: a quiet word says when everything
 * is safe. The weather is how it felt, one tap and never asked for. "Tidy up" gives the text
 * structure when the person wants it.
 */
import { useId, useState, type ReactNode } from "react";
import { MOOD_LABEL, MOODS } from "@/shared/mood";
import { TidyButton } from "@/ui/ai/tidy-button";
import { Weather } from "@/ui/art/pictures";
import { Button, Notice } from "@/ui/primitives";
import { useQuitOverview } from "@/ui/quit/quit-api";
import type { useEntryDraft } from "./use-entry-draft";
import styles from "./journal.module.css";

const GENERAL_PROMPTS = [
  "What is on your mind today?",
  "What felt easier than expected?",
  "What would you like to remember?",
];
const QUIT_PROMPTS = [
  "What was going on just before the urge?",
  "What do I get back by not doing it?",
  "What would I tell a friend in my place?",
  "What will I do next time it comes up?",
];

export function EntryComposer({
  draft,
  label = "What's on your mind?",
  quitPlanId = null,
  onDone,
  autoFocus = false,
  children,
}: {
  draft: ReturnType<typeof useEntryDraft>;
  label?: ReactNode;
  quitPlanId?: string | null;
  /** After everything is saved, when the person says they are finished. */
  onDone: () => void;
  autoFocus?: boolean;
  /** More about the entry, such as its date. */
  children?: ReactNode;
}) {
  const id = useId();
  const quit = useQuitOverview().data;
  const [prompting, setPrompting] = useState(quitPlanId !== null && draft.id === null);
  const [leaving, setLeaving] = useState(false);
  const { fields, set } = draft;
  const written = fields.body.trim() !== "" || fields.title.trim() !== "" || fields.mood !== null;
  // What is written for a quitting plan goes to the assistant only when the plans are shared.
  const shared = quitPlanId === null || quit?.settings.aiSharing === true;

  async function done() {
    setLeaving(true);
    if (await draft.finish()) onDone();
    setLeaving(false);
  }

  return (
    <div className={styles.composer} data-testid="entry-form">
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <textarea
        id={id}
        className={`fz-input ${styles.writing}`}
        value={fields.body}
        maxLength={20000}
        rows={4}
        autoFocus={autoFocus}
        onChange={(event) => set("body", event.target.value)}
        data-testid="entry-body"
      />

      <div className={styles.moods} role="group" aria-label="How did it feel? Optional.">
        {MOODS.map((mood) => (
          <button
            key={mood}
            type="button"
            aria-pressed={fields.mood === mood}
            onClick={() => set("mood", fields.mood === mood ? null : mood)}
            data-testid={`mood-${mood}`}
          >
            <Weather mood={mood} />
            {MOOD_LABEL[mood]}
          </button>
        ))}
      </div>

      <div className={styles.tools}>
        <TidyButton text={fields.body} allowed={shared} onChange={(text) => set("body", text)} />
        {fields.body.trim() === "" || prompting ? (
          <Button
            variant="quiet"
            small
            aria-expanded={prompting}
            onClick={() => setPrompting(!prompting)}
          >
            Need an idea?
          </Button>
        ) : null}
        <span role="status" className={styles.status} data-testid="entry-status">
          {draft.status}
        </span>
        {written ? (
          <Button disabled={leaving} onClick={() => void done()} data-testid="entry-done">
            Done
          </Button>
        ) : null}
      </div>
      {prompting ? (
        <div className={styles.promptList}>
          {(quitPlanId ? QUIT_PROMPTS : GENERAL_PROMPTS).map((prompt) => (
            <Button
              key={prompt}
              variant="line"
              small
              onClick={() => {
                set("body", fields.body ? `${fields.body}\n${prompt}\n` : `${prompt}\n`);
                setPrompting(false);
                document.getElementById(id)?.focus();
              }}
            >
              {prompt}
            </Button>
          ))}
        </div>
      ) : null}
      {quitPlanId ? (
        <p className="fz-hint">
          Written for your quitting plan. The assistant never reads it unless you share your plans
          on the Quit page.
        </p>
      ) : null}
      {draft.problem ? <Notice role="alert">{draft.problem}</Notice> : null}
      {children}
    </div>
  );
}
