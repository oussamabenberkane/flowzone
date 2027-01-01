"use client";

/**
 * "Tidy up" under a writing box: the assistant gives the person's own words structure, spelling
 * and flow without adding anything. Only the text in the box is sent, and only on this tap. One
 * more tap brings the original back.
 */
import { useState } from "react";
import { AI_TIDY_MAX_CHARS, AI_TIDY_MIN_CHARS } from "@/shared/ai";
import { messageFor } from "@/ui/api/client";
import { IconSparkle } from "@/ui/icons";
import { useOnline } from "@/ui/offline/connection";
import { Button } from "@/ui/primitives";
import { tidyText } from "./ai-api";
import { RESTING_COPY } from "./ai-copy";
import { useAi } from "./use-ai";

export function TidyButton({
  text,
  onChange,
  allowed = true,
}: {
  text: string;
  onChange: (text: string) => void;
  /** False for private writing the person has not chosen to share with the assistant. */
  allowed?: boolean;
}) {
  const ai = useAi();
  const online = useOnline();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [tidied, setTidied] = useState<{ before: string; after: string } | null>(null);
  const [asked, setAsked] = useState("");

  // Writing on after asking keeps the new words: the answer then no longer fits and is dropped.
  const [answer, setAnswer] = useState<string | null>(null);
  if (answer !== null) {
    setAnswer(null);
    if (text === asked) {
      setTidied({ before: text, after: answer });
      onChange(answer);
    }
  }

  const length = text.trim().length;
  if (!allowed || !ai.features || !online || length < AI_TIDY_MIN_CHARS) return null;
  if (length > AI_TIDY_MAX_CHARS)
    return <p className="fz-hint">Too long to tidy in one go. Try it with a shorter text.</p>;

  async function tidy() {
    setBusy(true);
    setProblem(null);
    setAsked(text);
    try {
      const result = await tidyText(text);
      if (result.available) setAnswer(result.text);
      else setProblem(RESTING_COPY[result.reason]);
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {tidied && tidied.after === text ? (
        <Button
          variant="line"
          small
          onClick={() => {
            onChange(tidied.before);
            setTidied(null);
          }}
          data-testid="tidy-undo"
        >
          Bring my text back
        </Button>
      ) : (
        <Button
          variant="line"
          small
          disabled={busy}
          onClick={() => void tidy()}
          data-tip="Fixes structure and spelling. Your meaning stays."
          data-testid="tidy"
        >
          <IconSparkle width={18} height={18} />
          {busy ? "Tidying…" : "Tidy up"}
        </Button>
      )}
      {problem ? (
        <p role="alert" className="fz-hint">
          {problem}
        </p>
      ) : null}
    </>
  );
}
