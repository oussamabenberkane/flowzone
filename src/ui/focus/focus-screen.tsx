"use client";

/**
 * Focus: one task, one step at a time. The leaf is the only thing on screen that matters.
 *
 * - The current step is the first open step, or the task itself when it has no steps.
 * - The timer is OFF until the person starts it. It counts down from the task's estimate
 *   (or 25 minutes). When it ends it says so once, without sound or pressure.
 * - "Park a thought" saves a note linked to this task, so an idea is not lost or acted on now.
 * - Completing a step offers the next one. Optional recording is separately consented.
 *
 * The extension point `task-assist` sits under the step ("I'm stuck", break down).
 */
import Link from "next/link";
import { Component, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import type { TaskDetailView, TaskView } from "@/shared/views";
import { messageFor } from "@/ui/api/client";
import { createEntry, getTask, getSettings } from "@/ui/api/resources";
import { workspacePreferencesAdapter, WORKSPACE_PREFERENCES_KEY } from "@/ui/api/workspace";
import { DEFAULT_WORKSPACE_PREFERENCES } from "@/shared/workspace";
import type { WorldSnapshot } from "@/ui/workspace/contracts";
import { WorldSurface } from "@/ui/world/world-surface";
import { useWorldLight } from "@/ui/world/use-world-light";
import { useFocusSession } from "./use-focus-session";
import styles from "./focus.module.css";
import { useQuery } from "@/ui/data/query";
import { ExtensionSlot } from "@/ui/extensions/slots";
import { LeafCheck } from "@/ui/leaf";
import { completeNow, refreshTaskViews, reopenNow } from "@/ui/tasks/task-actions";
import { Button, EmptyState, LoadingLine, Notice, TextAreaField } from "@/ui/primitives";
import { useToast } from "@/ui/toast";
import { TaskAssist } from "@/ui/ai/task-assist";
import { useAi } from "@/ui/ai/use-ai";
import { Leaf } from "@/ui/leaf";

const DEFAULT_TIMER_MINUTES = 25;
const AudioControls = dynamic(
  () => import("@/ui/world/audio-controls").then((m) => m.WorldAudioControls),
  { loading: () => <p>Loading optional sound controls…</p> },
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
  const [parked, setParked] = useState(0);
  const pendingThought = useRef<{ body: string; id: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [minimal, setMinimal] = useState(false);
  const [soundOpen, setSoundOpen] = useState(false);
  const [environment, setEnvironment] = useState<"woodland" | "moonlit" | null>(null);
  const [light, setLight] = useState<"day" | "night" | null>(null);
  const router = useRouter();
  const preferences = useQuery(WORKSPACE_PREFERENCES_KEY, workspacePreferencesAdapter.load);
  const settings = useQuery("settings", getSettings);
  const prefs = preferences.data ?? DEFAULT_WORKSPACE_PREFERENCES;
  const accountLight = useWorldLight(prefs.lightMode, settings.data?.timeZone ?? "UTC");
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

  async function complete(target: TaskView, label: string) {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      await completeNow(target);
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
        kind: "note",
        body,
        taskId: task.id,
        clientRequestId: pendingThought.current.id,
      });
      pendingThought.current = null;
      setThought("");
      setParked((count) => count + 1);
      await refreshTaskViews(task.id);
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setParking(false);
    }
  }

  const snapshot: WorldSnapshot = {
    tasks: [
      {
        id: task.id,
        title: task.title,
        status: task.status,
        position: task.position,
        projectId: task.projectId,
      },
    ],
    selectedTaskId: task.id,
    progress: taskDone ? 1 : 0,
    environment: environment ?? prefs.environment,
    theme: "dark",
    light: light ?? accountLight,
    motion: "still",
    quality: "still",
    companion: { form: prefs.companion.form, visible: false, cosmeticIds: [] },
  };
  return (
    <div className={styles.focus} data-minimal={minimal} data-testid="focus-screen">
      <div className={styles.topbar}>
        <div
          className="fz-muted"
          style={{ fontSize: "var(--text-sm)", textAlign: "left", width: "100%" }}
        >
          <Link href={`/tasks/${task.id}`}>Back to this task</Link>
        </div>
        <Button variant="line" onClick={() => setMinimal(!minimal)} aria-pressed={minimal}>
          {minimal ? "Show river" : "Minimal view"}
        </Button>
      </div>
      {!minimal && prefs.sceneEnabled ? (
        <div className={styles.scene}>
          <WorldSurface
            snapshot={snapshot}
            onIntent={(intent) => {
              if (intent.type === "inspectTask") router.push(`/tasks/${intent.taskId}`);
            }}
            fallback={<FocusLeaf done={taskDone} />}
          />
          <div className={styles.sceneTools}>
            <Button
              variant="line"
              onClick={() =>
                setEnvironment(snapshot.environment === "woodland" ? "moonlit" : "woodland")
              }
            >
              Preview {snapshot.environment === "woodland" ? "moonlit" : "woodland"}
            </Button>
            <Button
              variant="line"
              onClick={() => setLight(snapshot.light === "day" ? "night" : "day")}
            >
              Preview {snapshot.light === "day" ? "night" : "day"}
            </Button>
          </div>
        </div>
      ) : null}
      <div className={styles.work}>
        <div className={styles.current}>
          <p className="fz-muted">{step ? `A step in “${task.title}”` : "This one"}</p>
          {taskDone ? (
            <>
              <h1 className="fz-focus-step">{task.title}</h1>
              <p className="fz-muted">Done. Nicely finished.</p>
              <Button variant="line" small disabled={busy} onClick={() => void reopenTask()}>
                Reopen it
              </Button>
            </>
          ) : (
            <>
              <h1 className="fz-focus-step" data-testid="focus-step">
                {current?.title}
              </h1>
              {current ? (
                <LeafCheck
                  title={current.title}
                  status={current.status}
                  disabled={paused || busy}
                  onToggle={() =>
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
                  testId="focus-done"
                />
              ) : null}
              {paused ? <p className="fz-muted">This one is paused for now.</p> : null}
              {step && openSteps.length > 1 ? (
                <p
                  className="fz-muted"
                  style={{ fontSize: "var(--text-sm)" }}
                  data-testid="focus-next"
                >
                  Next: {openSteps[1].title}
                </p>
              ) : null}
            </>
          )}
        </div>

        <FocusTimer session={session} minutes={task.estimateMinutes ?? DEFAULT_TIMER_MINUTES} />
        <p className={styles.disclosure}>
          {prefs.focusCollectionEnabled && preferences.status === "ready"
            ? "Optional focus summaries are enabled. Only session references and elapsed time are sent."
            : "The timer stays on this page. Focus history collection is off or unavailable."}{" "}
          Leaving pauses the timer. Reloading starts with a new timer; unsaved thoughts are not
          restored.
        </p>
        {session.recordingError ? (
          <Notice role="status">
            Focus recording stopped. The local timer and task controls still work. This interval
            will not be backfilled.
          </Notice>
        ) : null}

        <ExtensionSlot name="task-assist" fallback={null}>
          {ai.features ? (
            <TaskAssist taskId={task.id} label="I'm stuck" testId="focus-task-assist" />
          ) : undefined}
        </ExtensionSlot>

        <section
          className="fz-stack"
          style={{ width: "100%", textAlign: "left" }}
          aria-labelledby="park-title"
        >
          <h2 id="park-title">Park a thought</h2>
          <p className="fz-muted" style={{ fontSize: "var(--text-sm)" }}>
            Save an idea to this task so it is not lost. You do not have to act on it now.
          </p>
          <TextAreaField
            label="Your thought"
            value={thought}
            onChange={(event) => setThought(event.target.value)}
            maxLength={20000}
            disabled={parking}
            rows={3}
            data-testid="park-input"
          />
          <div className="fz-row">
            <Button
              variant="line"
              onClick={() => void park()}
              disabled={parking || !thought.trim()}
              data-testid="park-save"
            >
              {parking ? "Parking…" : "Park it"}
            </Button>
            {parked > 0 ? (
              <span role="status" className="fz-muted" style={{ fontSize: "var(--text-sm)" }}>
                Parked. It is in this task&apos;s notes.
              </span>
            ) : null}
          </div>
        </section>

        {problem ? <Notice role="alert">{problem}</Notice> : null}
        <Button variant="line" onClick={() => setSoundOpen(!soundOpen)} aria-expanded={soundOpen}>
          {soundOpen ? "Close sound controls" : "Sound options"}
        </Button>
        {soundOpen ? (
          <OptionalSoundBoundary>
            <AudioControls />
          </OptionalSoundBoundary>
        ) : null}
      </div>
    </div>
  );
}

/** The single leaf on screen. Decorative: the text next to it says what to do. */
function FocusLeaf({ done }: { done: boolean }) {
  return (
    <div className="fz-focus-leaf" aria-hidden="true">
      <Leaf done={done} />
    </div>
  );
}

/**
 * The optional timer. It starts only when the person asks. Counts down in whole seconds and
 * announces the end once, politely, in a live region.
 */
function FocusTimer({
  minutes,
  session,
}: {
  minutes: number;
  session: ReturnType<typeof useFocusSession>;
}) {
  const { state } = session;
  const remaining = Math.max(0, Math.ceil((session.duration - session.elapsed) / 1000));

  if (state === "off") {
    return (
      <div className="fz-stack" style={{ justifyItems: "center" }}>
        <Button variant="line" onClick={session.resume} data-testid="timer-start">
          Start a {minutes} minute timer
        </Button>
        <p className="fz-muted" style={{ fontSize: "var(--text-sm)" }}>
          The timer is off until you start it.
        </p>
      </div>
    );
  }

  const mm = Math.floor(remaining / 60)
    .toString()
    .padStart(2, "0");
  const ss = (remaining % 60).toString().padStart(2, "0");

  return (
    <div className="fz-stack" style={{ justifyItems: "center" }} data-testid="timer">
      <p
        className="fz-timer"
        aria-label={`${Math.floor(remaining / 60)} minutes ${remaining % 60} seconds left`}
      >
        {mm}:{ss}
      </p>
      <p role="status" className="fz-muted" style={{ fontSize: "var(--text-sm)" }}>
        {state === "ended"
          ? "Time's up. Keep going, or take a breath."
          : state === "needs-resume"
            ? "Paused after five minutes without interaction. Resume when you choose."
            : state === "paused"
              ? "Paused. Resume when you choose."
              : "Going."}
      </p>
      <div className="fz-row" style={{ justifyContent: "center" }}>
        {state === "running" ? (
          <Button variant="line" small onClick={session.pause}>
            Pause
          </Button>
        ) : null}
        {state === "paused" || state === "needs-resume" ? (
          <Button small onClick={session.resume}>
            Resume
          </Button>
        ) : null}
        {state !== "ended" ? (
          <Button variant="quiet" small onClick={session.end}>
            End timer
          </Button>
        ) : (
          <>
            <p className="fz-muted">The timer ended. Your task stays open until you complete it.</p>
            <Button variant="line" onClick={session.reset}>
              Set up another timer
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
