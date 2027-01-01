"use client";

/**
 * Focus: one task, one step at a time, on one screen.
 *
 * - The current step is the first open step, or the task itself when it has no steps.
 * - Opening the screen starts the timer. It counts down from the task's estimate (or 25 minutes)
 *   and can be paused. When it ends it says so once, without sound or pressure.
 * - Finishing a step offers the next one, and finishing the task offers the next one of today.
 * - The boat crossing the river is the timer. Two buttons matter, Done and Pause; "I'm stuck",
 *   parking a thought and sound wait together behind one more.
 * - Recording focus time is a separate choice, made in Settings. While it is on the screen says so.
 *
 * The extension point `task-assist` sits with those buttons ("I'm stuck", break down).
 */
import Link from "next/link";
import { Component, useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import type { TaskDetailView, TaskView } from "@/shared/views";
import { messageFor } from "@/ui/api/client";
import { createEntry, getTask, getSettings } from "@/ui/api/resources";
import { workspacePreferencesAdapter, WORKSPACE_PREFERENCES_KEY } from "@/ui/api/workspace";
import { DEFAULT_WORKSPACE_PREFERENCES } from "@/shared/workspace";
import { useWorldLight } from "@/ui/world/use-world-light";
import { FocusRiver } from "./focus-river";
import { useFocusSession } from "./use-focus-session";
import styles from "./focus.module.css";
import { useQuery } from "@/ui/data/query";
import { ExtensionSlot } from "@/ui/extensions/slots";
import { Bloom } from "@/ui/art/bloom";
import { IconBack, IconMore } from "@/ui/icons";
import { nextPlannedTask } from "@/ui/today/planning";
import { loadToday, TODAY_KEY } from "@/ui/today/today-data";
import { completeNow, refreshTaskViews, reopenNow } from "@/ui/tasks/task-actions";
import {
  Button,
  EmptyState,
  IconButton,
  LoadingLine,
  Notice,
  TextAreaField,
} from "@/ui/primitives";
import { useToast } from "@/ui/toast";
import { TaskAssist } from "@/ui/ai/task-assist";
import { TidyButton } from "@/ui/ai/tidy-button";
import { useAi } from "@/ui/ai/use-ai";

const DEFAULT_TIMER_MINUTES = 25;
const AudioControls = dynamic(
  () => import("@/ui/world/audio-controls").then((m) => m.WorldAudioControls),
  { loading: () => <LoadingLine label="Loading optional sound controls…" /> },
);
class OptionalSoundBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p role="status">Sound controls could not load. Your timer and task controls still work.</p>
    ) : (
      this.props.children
    );
  }
}

export function FocusScreen({ id }: { id: string }) {
  const query = useQuery(`task:${id}`, () => getTask(id));

  if (!query.data) {
    if (query.status === "error") {
      return (
        <EmptyState
          title="We couldn't find that."
          action={
            <Link href="/today" className="fz-button fz-button--small">
              Back to Today
            </Link>
          }
        >
          {messageFor(query.error)}
        </EmptyState>
      );
    }
    return <LoadingLine label="Finding the leaf…" />;
  }

  return <FocusBody key={query.data.id} task={query.data} />;
}

function FocusBody({ task }: { task: TaskDetailView }) {
  const toast = useToast();
  const [problem, setProblem] = useState<string | null>(null);
  const [thought, setThought] = useState("");
  const [parking, setParking] = useState(false);
  const pendingThought = useRef<{ body: string; id: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(false);
  const [panel, setPanel] = useState<"thought" | "sound" | null>(null);
  // A repeating task moves on to its next day when done, so its status alone cannot say "finished".
  const [doneForNow, setDoneForNow] = useState(false);
  const preferences = useQuery(WORKSPACE_PREFERENCES_KEY, workspacePreferencesAdapter.load);
  const settings = useQuery("settings", getSettings);
  const prefs = preferences.data ?? DEFAULT_WORKSPACE_PREFERENCES;
  const light = useWorldLight(prefs.lightMode, settings.data?.timeZone ?? "UTC");
  const session = useFocusSession(
    task.id,
    task.estimateMinutes ?? DEFAULT_TIMER_MINUTES,
    preferences.status === "ready" && prefs.focusCollectionEnabled,
  );
  const ai = useAi();

  const openSteps = task.subtasks.filter((step) => step.status !== "completed");
  const step: TaskView | null = openSteps[0] ?? null;
  const taskDone = task.status === "completed";
  const current = step ?? (taskDone ? null : task);
  const repeating = task.recurrence !== null;
  const paused = task.recurrence?.paused === true;
  const finished = taskDone || doneForNow;
  const recorded = prefs.focusCollectionEnabled && preferences.status === "ready";
  const plan = useQuery(TODAY_KEY, loadToday).data?.today.plan.tasks ?? [];
  const nextTask = nextPlannedTask(plan.filter((item) => item.id !== task.id));

  // Starts by itself once it is known whether this time is recorded. A hidden page stays off and
  // shows the button instead.
  const waiting = preferences.status === "loading" || finished || paused;
  const begin = useEffectEvent(() => {
    if (session.state === "off") session.resume();
  });
  useEffect(() => {
    if (waiting) return;
    const timer = window.setTimeout(begin, 0);
    return () => window.clearTimeout(timer);
  }, [waiting]);

  async function complete(target: TaskView, label: string) {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      await completeNow(target);
      if (target.id === task.id) {
        if (session.state !== "off" && session.state !== "ended") session.end();
        setDoneForNow(repeating);
      }
      await refreshTaskViews(task.id);
      toast.show(label);
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  async function reopenTask() {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      await reopenNow(task);
      await refreshTaskViews(task.id);
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  async function park() {
    const body = thought.trim();
    if (!body) return;
    setParking(true);
    setProblem(null);
    try {
      if (pendingThought.current?.body !== body)
        pendingThought.current = { body, id: crypto.randomUUID() };
      await createEntry({
        body,
        taskId: task.id,
        clientRequestId: pendingThought.current.id,
      });
      pendingThought.current = null;
      setThought("");
      setPanel(null);
      toast.show("Parked in your journal.");
      await refreshTaskViews(task.id);
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setParking(false);
    }
  }

  const panelButton = (name: "thought" | "sound", label: string) => (
    <Button
      variant="quiet"
      small
      aria-expanded={panel === name}
      onClick={() => setPanel(panel === name ? null : name)}
      data-testid={`focus-${name}`}
    >
      {label}
    </Button>
  );

  return (
    <div className={styles.focus} data-river={prefs.sceneEnabled} data-testid="focus-screen">
      <div className={styles.topbar}>
        <Link href="/today" className="fz-button fz-button--quiet fz-button--small">
          <IconBack width={20} height={20} aria-hidden="true" /> Today
        </Link>
      </div>
      {prefs.sceneEnabled ? (
        <div className={styles.scene}>
          <FocusRiver
            travelled={finished ? 1 : session.elapsed / session.duration}
            light={light}
            environment={prefs.environment}
          />
        </div>
      ) : null}
      <div className={styles.work}>
        {finished ? (
          <>
            <div className={styles.current}>
              <span className={styles.bloom}>
                <Bloom />
              </span>
              <h1 className="fz-focus-step">{task.title}</h1>
              <p role="status">{doneForNow ? "Done for this time." : "Done. Nicely finished."}</p>
            </div>
            <div className={styles.main}>
              {nextTask ? (
                <Link
                  href={`/focus/${nextTask.id}`}
                  className={`fz-button ${styles.nextTask}`}
                  data-testid="focus-next-task"
                >
                  <span>Next: {nextTask.title}</span>
                </Link>
              ) : (
                <Link href="/today" className="fz-button">
                  Back to Today
                </Link>
              )}
              {taskDone ? (
                <Button variant="quiet" disabled={busy} onClick={() => void reopenTask()}>
                  Not done yet
                </Button>
              ) : null}
            </div>
          </>
        ) : (
          <>
            <div className={styles.current}>
              <h1 className="fz-focus-step" data-testid="focus-step">
                {current?.title}
              </h1>
              {step ? <p className="fz-muted">A step in “{task.title}”</p> : null}
              {paused ? <p className="fz-muted">This one is paused for now.</p> : null}
              {step && openSteps.length > 1 ? (
                <p className={styles.small} data-testid="focus-next">
                  Next: {openSteps[1].title}
                </p>
              ) : null}
            </div>
            <FocusTimer
              session={session}
              track={!prefs.sceneEnabled}
              more={
                <IconButton
                  label="Stuck, a thought, or sound"
                  aria-expanded={more}
                  onClick={() => setMore(!more)}
                  data-testid="focus-more"
                >
                  <IconMore />
                </IconButton>
              }
              minutes={task.estimateMinutes ?? DEFAULT_TIMER_MINUTES}
              done={
                current ? (
                  <Button
                    disabled={paused || busy}
                    onClick={() =>
                      void complete(
                        current,
                        step
                          ? openSteps.length > 1
                            ? "Step done."
                            : "Step done. That's the last one."
                          : repeating
                            ? "Done for this time."
                            : "Done.",
                      )
                    }
                    data-testid="focus-done"
                  >
                    {step ? "Step done" : "Done"}
                  </Button>
                ) : null
              }
            />
          </>
        )}

        {session.recordingError ? (
          <Notice role="status">
            Focus recording stopped. The timer still works, but this time is not saved.
          </Notice>
        ) : null}
        {problem ? <Notice role="alert">{problem}</Notice> : null}

        {finished || !more ? null : (
          <div className={`fz-card ${styles.more}`}>
            <div className={styles.tools}>
              <ExtensionSlot name="task-assist" fallback={null}>
                {ai.features ? (
                  <TaskAssist taskId={task.id} label="I'm stuck" testId="focus-task-assist" />
                ) : undefined}
              </ExtensionSlot>
              {panelButton("thought", "Park a thought")}
              {panelButton("sound", "Sound")}
            </div>
            {panel === "thought" ? (
              <form
                className={styles.panel}
                onSubmit={(event) => {
                  event.preventDefault();
                  void park();
                }}
              >
                <TextAreaField
                  label="Your thought"
                  hint="Saved in your journal, linked to this task."
                  value={thought}
                  onChange={(event) => setThought(event.target.value)}
                  maxLength={20000}
                  disabled={parking}
                  rows={2}
                  autoFocus
                  data-testid="park-input"
                />
                <div className="fz-row">
                  <Button
                    type="submit"
                    disabled={parking || !thought.trim()}
                    data-testid="park-save"
                  >
                    {parking ? "Parking…" : "Park it"}
                  </Button>
                  <TidyButton text={thought} onChange={setThought} />
                </div>
              </form>
            ) : null}
            {panel === "sound" ? (
              <div className={styles.panel}>
                <OptionalSoundBoundary>
                  <AudioControls />
                </OptionalSoundBoundary>
              </div>
            ) : null}
            {recorded ? null : (
              <p className={styles.small}>
                Your focus time is not recorded. <Link href="/settings#progress-title">Change</Link>
              </p>
            )}
          </div>
        )}
        {recorded && !finished ? (
          <p className={styles.small}>
            Your focus time is recorded: only which task and how long.{" "}
            <Link href="/settings#progress-title">Change</Link>
          </p>
        ) : null}
      </div>
    </div>
  );
}

/** The clock and the two buttons that matter. The end is announced once, in a live region. */
function FocusTimer({
  minutes,
  session,
  done,
  more,
  track,
}: {
  minutes: number;
  session: ReturnType<typeof useFocusSession>;
  /** The button that finishes the step. It leads, beside whatever the clock offers. */
  done: ReactNode;
  /** The one small button with the rest behind it. */
  more: ReactNode;
  /** Draws the way travelled as a line, where the river itself is switched off. */
  track: boolean;
}) {
  const { state } = session;
  const remaining = Math.max(0, Math.ceil((session.duration - session.elapsed) / 1000));
  const left =
    remaining === 0
      ? "Time's up"
      : remaining < 60
        ? "Less than a minute left"
        : `${Math.round(remaining / 60)} min left`;
  const note =
    state === "ended"
      ? "Keep going, or take a breath."
      : state === "needs-resume"
        ? "Paused after five quiet minutes."
        : state === "paused"
          ? "Paused."
          : "";

  return (
    <>
      <div data-testid="timer">
        {track ? (
          <span className={styles.track} aria-hidden="true">
            <span style={{ transform: `scaleX(${session.elapsed / session.duration})` }} />
          </span>
        ) : null}
        <p
          className={styles.clock}
          role="timer"
          aria-label={`${Math.floor(remaining / 60)} minutes ${remaining % 60} seconds left`}
        >
          {left}
        </p>
        <p role="status" className={styles.small}>
          {note}
        </p>
      </div>
      <div className={styles.main}>
        {done}
        {state === "running" ? (
          <Button variant="line" onClick={session.pause}>
            Pause
          </Button>
        ) : state === "ended" ? (
          <Button
            variant="line"
            onClick={() => {
              session.reset();
              session.resume();
            }}
          >
            {minutes} more min
          </Button>
        ) : (
          <Button variant="line" onClick={session.resume} data-testid="timer-start">
            {state === "off" ? "Start timer" : "Resume"}
          </Button>
        )}
        {more}
      </div>
    </>
  );
}
