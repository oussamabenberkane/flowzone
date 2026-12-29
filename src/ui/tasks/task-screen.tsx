"use client";

/**
 * A single task: its title, when, where, how it feels, its steps, its journal entries and the options
 * for a task that needs a fresh look. Edits save themselves a moment after they are made, with Undo
 * in the message. Each save sends only the fields that changed, so others are never overwritten.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type {
  EnergyLevel,
  ProjectView,
  TaskDetailView,
  TaskPriority,
  TaskView,
} from "@/shared/views";
import type { UpdateTaskInput } from "@/ui/api/resources";
import { messageFor } from "@/ui/api/client";
import {
  createTask,
  deleteTask,
  getTask,
  listEntries,
  listProjects,
  updateTask,
  skipTask,
} from "@/ui/api/resources";
import { useQuery } from "@/ui/data/query";
import { ExtensionSlot } from "@/ui/extensions/slots";
import { TaskNudgeControl } from "@/ui/nudges/task-nudge-control";
import { TaskAssist } from "@/ui/ai/task-assist";
import { useAi } from "@/ui/ai/use-ai";
import { FreshLookActions } from "@/ui/fresh-look/fresh-look-actions";
import { dayLabel, estimateLabel, timeLabel } from "@/ui/format";
import { LeafCheck } from "@/ui/leaf";
import { IconBack, IconFocus, IconPlus, IconTrash } from "@/ui/icons";
import {
  Button,
  ChoiceGroup,
  EmptyState,
  IconButton,
  LoadingLine,
  Notice,
  SelectField,
  TextField,
} from "@/ui/primitives";
import { useToast } from "@/ui/toast";
import { useAddToToday } from "@/ui/today/add-to-today";
import { useToday } from "@/ui/today/today-data";
import styles from "./tasks.module.css";
import { completeNow, refreshTaskViews, reopenNow } from "./task-actions";
import {
  draftFrom,
  recurrenceInputFrom,
  RecurrenceEditor,
  type RepeatDraft,
} from "./recurrence-editor";

const ESTIMATES = [15, 30, 45, 60, 90, 120, 180, 240];
const NO_ENERGY = "none";
/** Long enough to finish choosing a date or typing a number. */
const SAVE_AFTER_MS = 700;

export function TaskScreen({ id }: { id: string }) {
  const task = useQuery(`task:${id}`, () => getTask(id));
  const projects = useQuery("projects", listProjects);

  if (!task.data) {
    if (task.status === "error") {
      return (
        <EmptyState
          title="We couldn't find that."
          action={
            <Link href="/inbox" className="fz-button fz-button--small">
              Back to the Inbox
            </Link>
          }
        >
          {messageFor(task.error)}
        </EmptyState>
      );
    }
    return <LoadingLine label="Opening the leaf…" />;
  }

  // Task identity stays stable so a background refresh cannot discard an unsaved draft.
  return (
    <TaskEditor key={task.data.id} task={task.data} projects={projects.data?.projects ?? []} />
  );
}

interface Draft {
  title: string;
  started: boolean;
  projectId: string;
  date: string;
  time: string;
  priority: TaskPriority;
  energy: EnergyLevel | typeof NO_ENERGY;
  estimate: string;
  repeat: RepeatDraft;
}

function draftOf(task: TaskDetailView): Draft {
  return {
    title: task.title,
    started: task.status === "in_progress",
    projectId: task.projectId ?? "",
    date: task.dueDate ?? "",
    time: task.dueTime ?? "",
    priority: task.priority,
    energy: task.energy ?? NO_ENERGY,
    estimate: task.estimateMinutes === null ? "" : String(task.estimateMinutes),
    repeat: draftFrom(task.recurrence),
  };
}

/** Only the fields that differ from the saved task. An empty object means nothing to save. */
function changesFor(task: TaskDetailView, draft: Draft): UpdateTaskInput {
  const patch: UpdateTaskInput = {};
  const original = draftOf(task);
  const isSubtask = task.parentTaskId !== null;
  const completed = task.status === "completed";

  if (draft.title.trim() !== original.title && draft.title.trim().length > 0)
    patch.title = draft.title.trim();

  if (!completed && draft.started !== original.started)
    patch.status = draft.started ? "in_progress" : "pending";

  if (!isSubtask && draft.projectId !== original.projectId)
    patch.projectId = draft.projectId || null;

  const willRepeat = draft.repeat.kind !== "never";
  if (!willRepeat && draft.date !== original.date) patch.dueDate = draft.date || null;

  if (draft.time !== original.time) patch.dueTime = draft.time || null;
  if (draft.priority !== original.priority) patch.priority = draft.priority;
  if (draft.energy !== original.energy)
    patch.energy = draft.energy === NO_ENERGY ? null : draft.energy;

  const estimate = draft.estimate === "" ? null : Number(draft.estimate);
  if (estimate !== task.estimateMinutes) patch.estimateMinutes = estimate;

  if (
    !isSubtask &&
    JSON.stringify(recurrenceInputFrom(draft.repeat)) !==
      JSON.stringify(recurrenceInputFrom(original.repeat))
  ) {
    const next = recurrenceInputFrom(draft.repeat);
    patch.recurrence = next ?? null;
  }

  return patch;
}

/** False while a field is only half typed, such as the year of a date or an empty number. */
function complete(draft: Draft): boolean {
  const { kind, interval, dayOfMonth } = draft.repeat;
  const whole = (value: number, low: number, high: number) =>
    Number.isInteger(value) && value >= low && value <= high;
  return (
    draft.title.trim().length > 0 &&
    (draft.date === "" || draft.date >= "2000-01-01") &&
    (kind !== "every_n_days" || whole(interval, 2, 365)) &&
    (kind !== "monthly" || whole(dayOfMonth, 1, 31))
  );
}

/** The saved values, with anything the person changed while the save was on its way kept. */
function rebase(current: Draft, sent: Draft, saved: Draft): Draft {
  const kept = Object.keys(current).filter(
    (key) =>
      JSON.stringify(current[key as keyof Draft]) !== JSON.stringify(sent[key as keyof Draft]),
  );
  return { ...saved, ...Object.fromEntries(kept.map((key) => [key, current[key as keyof Draft]])) };
}

const newer = (a: TaskView, b: TaskView) => Date.parse(a.updatedAt) > Date.parse(b.updatedAt);

function TaskEditor({ task, projects }: { task: TaskDetailView; projects: ProjectView[] }) {
  const router = useRouter();
  const toast = useToast();
  const today = useToday();
  const river = useAddToToday();
  const [baseline, setBaseline] = useState(task);
  const [draft, setDraft] = useState<Draft>(() => draftOf(task));
  const [typingTitle, setTypingTitle] = useState(false);
  const [saving, setSaving] = useState(false);
  const [acting, setActing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  // The newest values, for a save that runs between two renders or after leaving the page.
  const latest = useRef({ baseline, draft });
  useEffect(() => {
    latest.current = { baseline, draft };
  }, [baseline, draft]);
  const inFlight = useRef<Promise<boolean> | null>(null);
  const gone = useRef(false);
  const ai = useAi();
  const isSubtask = task.parentTaskId !== null;
  const completed = task.status === "completed";
  const repeating = task.recurrence !== null;
  const paused = task.recurrence?.paused === true;

  const patch = useMemo(() => changesFor(baseline, draft), [baseline, draft]);
  const dirty = Object.keys(patch).length > 0;
  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    const next = { ...latest.current.draft, [key]: value };
    latest.current.draft = next;
    setDraft(next);
  }

  // Changed somewhere else, with nothing unsaved here: show the newer version.
  if (!dirty && !saving && !acting && !typingTitle && newer(task, baseline)) {
    setBaseline(task);
    setDraft(draftOf(task));
  }

  function acceptSaved(saved: TaskView, sent = draftOf(latest.current.baseline)) {
    const next = { ...latest.current.baseline, ...saved };
    const shown = rebase(latest.current.draft, sent, draftOf(next));
    latest.current = { baseline: next, draft: shown };
    setBaseline(next);
    setDraft(shown);
  }

  /** Puts back what one save changed. Works after leaving the page too. */
  async function undo(before: TaskDetailView, saved: TaskView) {
    try {
      const back = await updateTask(task.id, changesFor({ ...before, ...saved }, draftOf(before)));
      acceptSaved(back);
      await refreshTaskViews(task.id);
    } catch (error) {
      toast.show(messageFor(error), { tone: "problem" });
    }
  }

  /** Saves what changed, one request at a time. True when nothing is left to save. */
  async function save(): Promise<boolean> {
    while (inFlight.current) await inFlight.current;
    const { baseline: before, draft: sent } = latest.current;
    const change = changesFor(before, sent);
    if (Object.keys(change).length === 0) return true;
    if (!complete(sent)) return false;
    const run = (async () => {
      setSaving(true);
      setProblem(null);
      try {
        const saved = await updateTask(task.id, change);
        acceptSaved(saved, sent);
        toast.show("Saved.", { actionLabel: "Undo", onAction: () => void undo(before, saved) });
        return true;
      } catch (error) {
        if (gone.current) toast.show(messageFor(error), { tone: "problem" });
        else setProblem(messageFor(error));
        return false;
      } finally {
        inFlight.current = null;
        setSaving(false);
      }
    })();
    inFlight.current = run;
    const done = await run;
    if (done) await refreshTaskViews(task.id);
    return done;
  }
  const saveNow = useRef(save);
  useEffect(() => {
    saveNow.current = save;
  });

  // A failed save waits for the next change or "Try again", rather than asking over and over.
  useEffect(() => {
    if (!dirty || typingTitle || acting) return;
    const timer = window.setTimeout(() => void saveNow.current(), SAVE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [draft, baseline, dirty, typingTitle, acting]);

  // Leaving the page takes the last change along.
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      void saveNow.current();
    };
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function toggleDone() {
    if (acting) return;
    setActing(true);
    setProblem(null);
    try {
      if (!(await save())) return;
      const saved = completed ? await reopenNow(task) : await completeNow(task);
      acceptSaved(saved);
      await refreshTaskViews(task.id);
      toast.show(
        completed ? "Reopened." : repeating ? "Done for this time." : "Done.",
        !completed && !repeating
          ? {
              actionLabel: "Undo",
              onAction: () => {
                void reopenNow(task)
                  .then(() => refreshTaskViews(task.id))
                  .catch((error) => toast.show(messageFor(error), { tone: "problem" }));
              },
            }
          : {},
      );
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setActing(false);
    }
  }

  async function skipOccurrence() {
    const occurrence = task.recurrence?.currentOccurrence;
    if (!occurrence || acting) return;
    setActing(true);
    try {
      if (!(await save())) return;
      const saved = await skipTask(task.id, occurrence);
      acceptSaved(saved);
      await refreshTaskViews(task.id);
      toast.show("Skipped this occurrence. The repeat setting stays the same.");
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setActing(false);
    }
  }

  return (
    <div className={`fz-stack ${styles.editor}`} style={{ gap: "var(--space-5)" }}>
      <Link
        href="/today"
        className="fz-button fz-button--quiet fz-button--small"
        style={{ justifySelf: "start", marginInlineStart: "calc(var(--space-3) * -1)" }}
        onClick={(event) => {
          // Back to the list it was opened from. A page opened by itself goes to Today.
          if (window.history.length < 2 || event.ctrlKey || event.metaKey || event.shiftKey) return;
          event.preventDefault();
          router.back();
        }}
      >
        <IconBack width={20} height={20} aria-hidden="true" /> Back
      </Link>
      <header>
        <div style={{ minWidth: 0 }}>
          <h1 style={{ fontSize: "var(--text-2xl)", overflowWrap: "anywhere" }}>{task.title}</h1>
          <p className="fz-muted" style={{ fontSize: "var(--text-sm)" }}>
            {completed
              ? "Done"
              : repeating
                ? task.recurrence?.paused
                  ? "Paused"
                  : task.recurrence?.currentOccurrence
                    ? `Next: ${dayLabel(task.recurrence.currentOccurrence, today)}`
                    : "Repeats"
                : isSubtask
                  ? "A step inside a larger task"
                  : [
                      task.dueDate
                        ? `${dayLabel(task.dueDate, today)}${task.dueTime ? ` at ${timeLabel(task.dueTime)}` : ""}`
                        : "No date",
                      estimateLabel(task.estimateMinutes),
                    ]
                      .filter(Boolean)
                      .join(", ")}
          </p>
        </div>
      </header>

      {task.recurrence?.adjustSuggested ? (
        <Notice>This one has been quiet for a while. Repeat it less often, or pause it?</Notice>
      ) : null}

      <div className="fz-row">
        {completed ? (
          <Button
            variant="line"
            onClick={() => void toggleDone()}
            disabled={acting}
            data-testid="task-done"
          >
            Not done yet
          </Button>
        ) : (
          <>
            <Link href={`/focus/${task.id}`} className="fz-button">
              <IconFocus aria-hidden="true" width={20} height={20} />
              Start
            </Link>
            <Button
              variant="line"
              onClick={() => void toggleDone()}
              disabled={acting || paused}
              data-testid="task-done"
            >
              {repeating ? "Done for this time" : "Done"}
            </Button>
            {!isSubtask && !paused && river.onToday(task.id) === false ? (
              <Button
                variant="quiet"
                disabled={acting}
                onClick={() => {
                  setActing(true);
                  void river.add(task.id).finally(() => setActing(false));
                }}
                data-testid="task-today"
              >
                <IconPlus aria-hidden="true" width={18} height={18} />
                Today
              </Button>
            ) : null}
          </>
        )}
      </div>
      <details className={`fz-fold ${styles.details}`}>
        <summary>Details</summary>
        <fieldset className="fz-stack" disabled={acting}>
          <legend className="fz-visually-hidden">Task details</legend>

          <TextField
            label="Title"
            value={draft.title}
            maxLength={500}
            onChange={(event) => set("title", event.target.value)}
            onFocus={() => setTypingTitle(true)}
            onBlur={() => setTypingTitle(false)}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
            data-testid="task-title"
          />

          {!isSubtask ? (
            <SelectField
              label="Project"
              value={draft.projectId}
              onChange={(event) => set("projectId", event.target.value)}
            >
              <option value="">No project (Inbox)</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </SelectField>
          ) : null}

          {!repeating ? (
            <div className="fz-two">
              <TextField
                label="Date"
                type="date"
                value={draft.date}
                onChange={(event) => {
                  set("date", event.target.value);
                  if (!event.target.value) set("time", "");
                }}
                data-testid="task-date"
              />
              <TextField
                label="Time"
                type="time"
                value={draft.time}
                disabled={!draft.date && !repeating}
                hint={draft.date ? undefined : "Choose a date to set a time."}
                onChange={(event) => set("time", event.target.value)}
                data-testid="task-time"
              />
            </div>
          ) : (
            <TextField
              label="Time"
              type="time"
              value={draft.time}
              onChange={(event) => set("time", event.target.value)}
              hint="The day comes from the repeat setting below."
              data-testid="task-time"
            />
          )}

          <ChoiceGroup<TaskPriority>
            legend="Priority"
            name="task-priority"
            testId="task-priority"
            value={draft.priority}
            onChange={(value) => set("priority", value)}
            options={[
              { value: "low", label: "Low" },
              { value: "normal", label: "Normal" },
              { value: "high", label: "High" },
            ]}
          />

          <ChoiceGroup<EnergyLevel | typeof NO_ENERGY>
            legend="Energy it needs"
            name="task-energy"
            testId="task-energy"
            value={draft.energy}
            onChange={(value) => set("energy", value)}
            options={[
              { value: "low", label: "Low" },
              { value: "medium", label: "Medium" },
              { value: "high", label: "High" },
              { value: NO_ENERGY, label: "Not set" },
            ]}
          />

          <SelectField
            label="How long it takes"
            value={draft.estimate}
            onChange={(event) => set("estimate", event.target.value)}
          >
            <option value="">Not set</option>
            {ESTIMATES.map((minutes) => (
              <option key={minutes} value={minutes}>
                About {minutes < 60 ? `${minutes} min` : `${minutes / 60} h`}
              </option>
            ))}
            {draft.estimate !== "" && !ESTIMATES.includes(Number(draft.estimate)) ? (
              <option value={draft.estimate}>About {draft.estimate} min</option>
            ) : null}
          </SelectField>

          {!isSubtask ? (
            <RecurrenceEditor
              draft={draft.repeat}
              onChange={(next) => set("repeat", next)}
              allowPause={repeating || draft.repeat.kind !== "never"}
            />
          ) : null}
        </fieldset>
      </details>

      {problem ? (
        <Notice role="alert">
          {problem}{" "}
          {dirty ? (
            <Button variant="line" small onClick={() => void save()} data-testid="task-save">
              Try again
            </Button>
          ) : null}
        </Notice>
      ) : null}

      {!isSubtask ? <StepsSection task={task} /> : null}
      <ExtensionSlot name="task-assist" fallback={null}>
        {ai.features && !isSubtask ? (
          <TaskAssist taskId={task.id} label="Find steps for me" testId="detail-task-assist" />
        ) : undefined}
      </ExtensionSlot>
      <JournalSection taskId={task.id} />

      <details className="fz-fold" data-testid="task-options">
        <summary>More</summary>
        {repeating && !paused ? (
          <Button variant="line" disabled={acting} onClick={() => void skipOccurrence()}>
            Skip this time
          </Button>
        ) : null}
        {!completed ? (
          <FreshLookActions task={task} today={today} onDone={() => router.push("/inbox")} />
        ) : null}
        <ExtensionSlot name="task-detail-mute">
          <TaskNudgeControl taskId={task.id} />
        </ExtensionSlot>
        <DeleteTask
          taskId={task.id}
          onDeleted={() => router.push("/inbox")}
          confirming={confirmingDelete}
          setConfirming={setConfirmingDelete}
        />
      </details>
    </div>
  );
}

function StepsSection({ task }: { task: TaskDetailView }) {
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());

  async function addStep() {
    const value = title.trim();
    if (!value || busy) return;
    setBusy(true);
    try {
      await createTask({ title: value, parentTaskId: task.id, clientRequestId: requestId });
      setTitle("");
      setRequestId(crypto.randomUUID());
      await refreshTaskViews(task.id);
    } catch (error) {
      toast.show(messageFor(error), { tone: "problem" });
    } finally {
      setBusy(false);
    }
  }

  async function toggleStep(step: TaskView) {
    try {
      if (step.status === "completed") await reopenNow(step);
      else await completeNow(step);
      await refreshTaskViews(task.id);
    } catch (error) {
      toast.show(messageFor(error), { tone: "problem" });
    }
  }

  async function removeStep(step: TaskView) {
    try {
      await deleteTask(step.id);
      await refreshTaskViews(task.id);
    } catch (error) {
      toast.show(messageFor(error), { tone: "problem" });
    }
  }

  return (
    <section className="fz-stack" aria-labelledby="steps-title" data-testid="task-steps">
      <h2 id="steps-title">Steps</h2>
      {task.subtasks.length === 0 ? null : (
        <ul className="fz-list">
          {task.subtasks.map((step) => (
            <li key={step.id} className={`fz-task${step.status === "completed" ? " is-done" : ""}`}>
              <LeafCheck
                title={step.title}
                status={step.status}
                onToggle={() => void toggleStep(step)}
                testId="step-check"
              />
              <div className="fz-task-body">
                <span>{step.title}</span>
              </div>
              <IconButton label={`Remove step ${step.title}`} onClick={() => void removeStep(step)}>
                <IconTrash />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      <div className="fz-row" style={{ alignItems: "flex-end" }}>
        <TextField
          label="Add a step"
          value={title}
          maxLength={500}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void addStep();
            }
          }}
          data-testid="step-input"
        />
        <Button
          variant="line"
          onClick={() => void addStep()}
          disabled={busy || !title.trim()}
          data-testid="step-add"
        >
          Add step
        </Button>
      </div>
    </section>
  );
}

function JournalSection({ taskId }: { taskId: string }) {
  const today = useToday();
  const written = useQuery(`entries:task:${taskId}`, () => listEntries({ taskId, limit: 20 }));
  const entries = written.data?.entries ?? [];

  return (
    <section className="fz-stack" aria-labelledby="task-journal-title" data-testid="task-journal">
      <div className="fz-row" style={{ justifyContent: "space-between" }}>
        <h2 id="task-journal-title">Journal</h2>
        <Link
          href={`/journal/new?taskId=${taskId}`}
          className="fz-button fz-button--line fz-button--small"
        >
          Write
        </Link>
      </div>
      {written.status === "loading" ? <LoadingLine label="Getting what you wrote…" /> : null}
      {written.status === "error" ? (
        <Notice role="alert">
          {messageFor(written.error)}{" "}
          <Button variant="line" onClick={() => void written.refresh()}>
            Try again
          </Button>
        </Notice>
      ) : null}
      {entries.length > 0 ? (
        <ul className="fz-list">
          {entries.map((entry) => (
            <li key={entry.id}>
              <Link href={`/journal/${entry.id}`} className="fz-link-row">
                <span style={{ fontWeight: 600 }}>
                  {entry.title || entry.body.slice(0, 60) || "Untitled"}
                </span>
                <span className="fz-task-meta">{dayLabel(entry.entryDate, today)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function DeleteTask({
  taskId,
  onDeleted,
  confirming,
  setConfirming,
}: {
  taskId: string;
  onDeleted: () => void;
  confirming: boolean;
  setConfirming: (value: boolean) => void;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    try {
      await deleteTask(taskId);
      await refreshTaskViews(taskId);
      toast.show("Deleted.");
      onDeleted();
    } catch (error) {
      toast.show(messageFor(error), { tone: "problem" });
      setBusy(false);
    }
  }

  return (
    <section className="fz-stack" aria-label="Delete">
      {confirming ? (
        <>
          <p>
            Delete this for good? Its steps and history go with it. “Let it go” keeps them in your
            export.
          </p>
          <div className="fz-row">
            <Button onClick={() => void remove()} disabled={busy} data-testid="task-delete-confirm">
              Yes, delete it
            </Button>
            <Button variant="quiet" onClick={() => setConfirming(false)}>
              Keep it
            </Button>
          </div>
        </>
      ) : (
        <div>
          <Button variant="quiet" onClick={() => setConfirming(true)} data-testid="task-delete">
            <IconTrash aria-hidden="true" width={18} height={18} />
            Delete this task
          </Button>
        </div>
      )}
    </section>
  );
}
