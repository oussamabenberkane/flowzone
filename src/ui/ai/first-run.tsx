"use client";

/**
 * The first visit, in two small steps: one thing for today, which floats onto the river, and then
 * whether to have a helper. Shown once, on a new account. Everything about the assistant starts
 * off; "Yes" turns on only "Tasks and chat", and the other switches stay off until they are chosen
 * in Settings.
 *
 * It is a dismissable sheet, not a gate: Escape and the close button finish it, so FlowZone is
 * never blocked. Completion is stored through the settings API (firstRunCompleted), not on the
 * device.
 */
import { useRef, useState, type FormEvent } from "react";
import { messageFor } from "@/ui/api/client";
import { createTask, getSettings, parseQuickAdd, updateSettings } from "@/ui/api/resources";
import { Picture, TaskPicture } from "@/ui/art/pictures";
import { setQueryData, useQuery } from "@/ui/data/query";
import { Button, Notice, Sheet, TextField } from "@/ui/primitives";
import { refreshTaskViews } from "@/ui/tasks/task-actions";
import { useToast } from "@/ui/toast";
import { addToToday } from "@/ui/today/add-to-today";
import { updateConsent } from "./ai-api";
import { HELPER_FACTS, WARNING_HEADING, WARNING_TEXT } from "./ai-copy";
import { afterAiChange } from "./use-ai";

export function FirstRunChoices() {
  const settings = useQuery("settings", getSettings);
  const toast = useToast();
  const [step, setStep] = useState<"task" | "helper">("task");
  const [text, setText] = useState("");
  const [requestId] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const finishedRef = useRef(false);

  // Cached data is cleared for a moment on each visit, once the app knows who is signed in. Keep
  // the last known answer meanwhile, so the sheet does not close under the person's hands.
  const completed = settings.data?.firstRunCompleted;
  const [waiting, setWaiting] = useState(false);
  if (completed !== undefined && waiting === completed) setWaiting(!completed);
  const shown = waiting && !finished;

  async function addFirst(event: FormEvent) {
    event.preventDefault();
    const words = text.trim();
    if (!words || busy) return;
    setBusy(true);
    setProblem(null);
    try {
      const read = await parseQuickAdd({ text: words }).catch(() => null);
      const task = await createTask({
        title: read?.title || words,
        dueDate: read?.dueDate ?? null,
        dueTime: read?.dueTime ?? null,
        clientRequestId: requestId,
      });
      await addToToday(task.id);
      await refreshTaskViews();
      setStep("helper");
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  async function finish(helper: boolean | null) {
    if (finishedRef.current || busy) return;
    setBusy(true);
    setProblem(null);
    try {
      if (helper) {
        const view = await updateConsent({ ai_features: true });
        setQueryData("settings", () => view);
      }
      const view = await updateSettings({ firstRunCompleted: true });
      setQueryData("settings", () => view);
      await afterAiChange();
      finishedRef.current = true;
      setFinished(true);
    } catch (error) {
      // Closed with Escape while offline: the sheet is gone already, so say what happened.
      if (helper === null) toast.show(messageFor(error), { tone: "problem" });
      else setProblem(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      open={shown}
      onClose={() => {
        // Escape or the close button leaves everything off. A sheet the app itself closed is not
        // an answer, so it must not count as one.
        if (shown && !finishedRef.current) void finish(null);
      }}
      title={step === "task" ? "What's one thing for today?" : "Want a helper?"}
      figure={
        step === "helper" ? (
          <Picture kind="mail" />
        ) : text.trim() ? (
          <TaskPicture title={text} />
        ) : undefined
      }
      testId="first-run-sheet"
    >
      {step === "task" ? (
        <form className="fz-sheet-body" onSubmit={addFirst}>
          <TextField
            label="Anything small counts"
            placeholder="Call Sam"
            value={text}
            maxLength={500}
            autoComplete="off"
            onChange={(event) => setText(event.target.value)}
            data-testid="first-run-task"
          />
          {problem ? <Notice role="alert">{problem}</Notice> : null}
          <div className="fz-sheet-foot">
            <Button variant="quiet" disabled={busy} onClick={() => setStep("helper")}>
              Not now
            </Button>
            <Button type="submit" disabled={busy || !text.trim()} data-testid="first-run-add">
              {busy ? "Adding…" : "Put it on my river"}
            </Button>
          </div>
        </form>
      ) : (
        <>
          <p>{HELPER_FACTS}</p>
          <details className="fz-fold">
            <summary>{WARNING_HEADING}</summary>
            <p>{WARNING_TEXT}</p>
          </details>
          {problem ? <Notice role="alert">{problem}</Notice> : null}
          <div className="fz-sheet-foot">
            <Button
              variant="line"
              disabled={busy}
              onClick={() => void finish(false)}
              data-testid="first-run-skip"
            >
              No, thanks
            </Button>
            <Button disabled={busy} onClick={() => void finish(true)} data-testid="first-run-save">
              Yes, turn it on
            </Button>
          </div>
          <p className="fz-hint">You can change this any time in Settings.</p>
        </>
      )}
    </Sheet>
  );
}
