"use client";

/**
 * The journal: everything written down, from a passing thought to how a day went. An entry can be
 * linked to a task or a project, or written for a quitting plan.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import type { EntryView, ProjectView, TaskView } from "@/shared/views";
import { isNetworkError, messageFor } from "@/ui/api/client";
import { saveCapture } from "@/ui/offline/capture-queue";
import { useOnline } from "@/ui/offline/connection";
import {
  createEntry,
  deleteEntry,
  getEntry,
  listEntries,
  listProjects,
  listTasks,
  updateEntry,
} from "@/ui/api/resources";
import { invalidate, useQuery } from "@/ui/data/query";
import { dayLabel } from "@/ui/format";
import {
  Button,
  EmptyState,
  LoadingLine,
  Notice,
  ScreenTitle,
  SelectField,
  TextAreaField,
  TextField,
} from "@/ui/primitives";
import { useToast } from "@/ui/toast";
import { useToday } from "@/ui/today/today-data";
import { WorkspaceFrame } from "@/ui/workspace/workspace-frame";
import { useWorkspacePresence } from "@/ui/world/use-workspace-presence";
import styles from "./journal.module.css";
import { EntryRequestKey } from "./request-key";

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

/** The first words of an entry, for lists. */
export const entryHeading = (entry: Pick<EntryView, "title" | "body">) =>
  entry.title ||
  entry.body
    .split("\n")
    .find((line) => line.trim())
    ?.slice(0, 100) ||
  "Untitled";

export function JournalScreen() {
  const today = useToday();
  const [offset, setOffset] = useState(0);
  const query = useQuery(`entries:list:${offset}`, () => listEntries({ limit: 50, offset }));
  const entries = query.data?.entries ?? [];

  return (
    <div className={styles.index}>
      <ScreenTitle title="Journal" detail="Thoughts to keep, and how your days went." />

      <Link href="/journal/new" className={styles.createLink} data-testid="new-entry">
        <strong>New entry</strong>
        <span>A passing thought or a line about your day</span>
      </Link>

      <div className={styles.library}>
        {query.status === "loading" && !query.data ? <LoadingLine /> : null}
        {query.status === "error" ? (
          <Notice role="alert">
            {messageFor(query.error)}{" "}
            <Button variant="quiet" onClick={() => void query.refresh()}>
              Try again
            </Button>
          </Notice>
        ) : null}
        {query.status === "ready" && entries.length === 0 ? (
          <EmptyState title="Nothing written yet.">
            Jot down a thought or write a line about your day.
          </EmptyState>
        ) : null}
        {entries.length > 0 ? (
          <ul className={styles.entries} data-testid="journal-list">
            {entries.map((entry) => (
              <li key={entry.id}>
                <Link href={`/journal/${entry.id}`} className={styles.entryLink}>
                  <span style={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                    {entryHeading(entry)}
                  </span>
                  <span className="fz-task-meta">
                    {dayLabel(entry.entryDate, today)}
                    {entry.taskId || entry.projectId || entry.quitPlanId ? ", linked" : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        {query.data && (offset > 0 || query.data.hasMore) ? (
          <div className={styles.pagination}>
            <Button
              variant="quiet"
              disabled={offset === 0}
              onClick={() => setOffset(Math.max(0, offset - 50))}
            >
              Previous
            </Button>
            <span>Page {Math.floor(offset / 50) + 1}</span>
            <Button
              variant="quiet"
              disabled={!query.data.hasMore}
              onClick={() => setOffset(offset + 50)}
            >
              Next
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export interface EntryFormStart {
  taskId?: string | null;
  projectId?: string | null;
  quitPlanId?: string | null;
  entryDate?: string | null;
}

/** Writes a new entry (`entryId` null) or edits an existing one. */
export function EntryForm({
  entryId,
  start = {},
}: {
  entryId: string | null;
  start?: EntryFormStart;
}) {
  const existing = useQuery(entryId ? `entry:${entryId}` : null, () => getEntry(entryId ?? ""));
  if (entryId && !existing.data) {
    if (existing.status === "error") {
      return (
        <EmptyState
          title="We couldn't find that."
          action={
            <Link href="/journal" className="fz-button fz-button--small">
              Back to journal
            </Link>
          }
        >
          {messageFor(existing.error)}
        </EmptyState>
      );
    }
    return <LoadingLine label="Opening it…" />;
  }
  return (
    <EntryEditor
      // A new entry is keyed by its entry point, so a second new entry started in the app (for
      // example from another task) never reuses the first one's form state and request id, which the server would treat as a retry and silently drop.
      key={existing.data ? existing.data.id : `new:${JSON.stringify(start)}`}
      entry={existing.data ?? null}
      start={start}
    />
  );
}

function EntryEditor({ entry, start }: { entry: EntryView | null; start: EntryFormStart }) {
  useWorkspacePresence("writing");
  const router = useRouter();
  const toast = useToast();
  const today = useToday();
  const online = useOnline();
  const tasks = useQuery("tasks:open", () => listTasks({ status: "open", limit: 100 }));
  const projects = useQuery("projects", listProjects);
  const [requestId] = useState(() => new EntryRequestKey());
  const saving = useRef(false);
  const leaving = useRef(false);

  const [title, setTitle] = useState(entry?.title ?? "");
  const [body, setBody] = useState(entry?.body ?? "");
  // Today can arrive after the form opens, so it fills the date until the person picks one.
  const [pickedDate, setEntryDate] = useState<string | null>(null);
  const startingDate = entry?.entryDate ?? start.entryDate ?? today ?? "";
  const entryDate = pickedDate ?? startingDate;
  const [taskId, setTaskId] = useState(entry?.taskId ?? start.taskId ?? "");
  const [projectId, setProjectId] = useState(entry?.projectId ?? start.projectId ?? "");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [showDetails, setShowDetails] = useState(
    Boolean(entry?.taskId || entry?.projectId || start.taskId || start.projectId),
  );
  const quitPlanId = entry ? entry.quitPlanId : (start.quitPlanId ?? null);
  const [showPrompts, setShowPrompts] = useState(quitPlanId !== null && entry === null);

  const isNew = entry === null;
  const taskOptions: TaskView[] = tasks.data?.tasks ?? [];
  const projectOptions: ProjectView[] = projects.data?.projects ?? [];
  const backTo = quitPlanId ? `/quit/${quitPlanId}` : "/journal";
  const dirty =
    title !== (entry?.title ?? "") ||
    body !== (entry?.body ?? "") ||
    entryDate !== startingDate ||
    taskId !== (entry?.taskId ?? start.taskId ?? "") ||
    projectId !== (entry?.projectId ?? start.projectId ?? "");

  useEffect(() => {
    function beforeUnload(event: BeforeUnloadEvent) {
      if ((dirty || busy) && !leaving.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty, busy]);

  useEffect(() => {
    function guardAppLink(event: globalThis.MouseEvent) {
      if ((!dirty && !busy) || leaving.current || !(event.target instanceof Element)) return;
      const link = event.target.closest("a[href]");
      if (
        !link ||
        link.closest("[data-testid='entry-form']") ||
        link.classList.contains(styles.back)
      )
        return;
      if (!window.confirm("Discard your unsaved changes?")) {
        event.preventDefault();
        event.stopPropagation();
      } else leaving.current = true;
    }
    document.addEventListener("click", guardAppLink, true);
    return () => document.removeEventListener("click", guardAppLink, true);
  }, [dirty, busy]);

  function cancel(event: MouseEvent<HTMLAnchorElement>) {
    if (busy) {
      event.preventDefault();
      return;
    }
    if (dirty && !window.confirm("Discard your unsaved changes?")) event.preventDefault();
    else leaving.current = true;
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving.current) return;
    if (!title.trim() && !body.trim()) {
      setProblem("Write a title or a few words first.");
      return;
    }
    saving.current = true;
    setBusy(true);
    setProblem(null);
    const values = {
      title: title.trim() || null,
      body,
      entryDate: entryDate || undefined,
      taskId: taskId || null,
      projectId: projectId || null,
    };
    // A new entry can wait on the device; an edit needs the server, so it says so and keeps the words.
    const canQueue = !entry;
    const destination = taskId && isNew && start.taskId ? `/tasks/${taskId}` : backTo;
    const idempotencyKey = requestId.get();
    let createdOnServer = false;
    if (!online && canQueue) {
      await keepOnDevice();
      return;
    }
    if (!online) {
      saving.current = false;
      setBusy(false);
      setProblem("Editing needs a connection. Your words are still here, so nothing is lost.");
      return;
    }
    try {
      if (entry) {
        await updateEntry(entry.id, values);
      } else {
        const created = await createEntry({
          ...values,
          quitPlanId,
          clientRequestId: idempotencyKey,
        });
        createdOnServer = true;
        if (
          created.body !== values.body ||
          created.title !== values.title ||
          created.taskId !== values.taskId ||
          created.projectId !== values.projectId ||
          (values.entryDate && created.entryDate !== values.entryDate)
        ) {
          await updateEntry(created.id, values);
        }
      }
      requestId.release();
      await invalidate("entries", "task:", "tasks:");
      toast.show("Saved.");
      leaving.current = true;
      router.push(destination);
    } catch (error) {
      if (isNetworkError(error) && canQueue && !createdOnServer) {
        await keepOnDevice();
        return;
      }
      setProblem(`${messageFor(error)} Your draft is still here. Try Save again.`);
    } finally {
      saving.current = false;
      setBusy(false);
    }

    async function keepOnDevice() {
      try {
        await saveCapture({
          entry: { ...values, quitPlanId },
          clientRequestId: idempotencyKey,
        });
        requestId.release();
        toast.show("Saved on this device. It will arrive when you're back online.");
        leaving.current = true;
        router.push(destination);
      } catch (error) {
        setProblem(`${messageFor(error)} Your draft is still here. Try Save again.`);
      } finally {
        saving.current = false;
        setBusy(false);
      }
    }
  }

  async function remove() {
    if (!entry || saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      await deleteEntry(entry.id);
      await invalidate("entries");
      toast.show("Deleted.");
      leaving.current = true;
      router.push(backTo);
    } catch (error) {
      setProblem(messageFor(error));
      setBusy(false);
    } finally {
      saving.current = false;
    }
  }

  return (
    <WorkspaceFrame writing>
      <div className={styles.editor}>
        <Link href={backTo} className={styles.back} onClick={cancel}>
          {quitPlanId ? "Back to your plan" : "Back to journal"}
        </Link>
        <form onSubmit={save} className={styles.form} data-testid="entry-form">
          <ScreenTitle
            title={isNew ? "New entry" : "Journal entry"}
            detail="Write freely. Prompts are optional."
          />

          <TextField
            label="Title (optional)"
            value={title}
            maxLength={200}
            onChange={(event) => setTitle(event.target.value)}
            data-testid="entry-title"
          />
          <div className={styles.bodyField}>
            <TextAreaField
              label="Your entry"
              hint="Plain text. Your spacing and line breaks are kept."
              value={body}
              maxLength={20000}
              rows={12}
              onChange={(event) => setBody(event.target.value)}
              data-testid="entry-body"
            />
          </div>

          <div className={styles.prompts}>
            <Button
              variant="quiet"
              aria-expanded={showPrompts}
              onClick={() => setShowPrompts(!showPrompts)}
            >
              Optional writing prompts
            </Button>
            {showPrompts ? (
              <div className={styles.promptList}>
                {(quitPlanId ? QUIT_PROMPTS : GENERAL_PROMPTS).map((prompt) => (
                  <Button
                    key={prompt}
                    variant="line"
                    onClick={() => setBody(body ? `${body}\n${prompt}\n` : `${prompt}\n`)}
                  >
                    {prompt}
                  </Button>
                ))}
              </div>
            ) : null}
            {quitPlanId ? (
              <p className="fz-muted">
                Written for your quitting plan. The assistant never reads it unless you share your
                plans on the Quit page.
              </p>
            ) : null}
          </div>

          <div className={styles.details}>
            <TextField
              label="Date"
              type="date"
              required
              value={entryDate}
              onChange={(event) => setEntryDate(event.target.value)}
              data-testid="entry-date"
            />
            <Button
              variant="quiet"
              aria-expanded={showDetails}
              onClick={() => setShowDetails(!showDetails)}
            >
              {showDetails ? "Hide connections" : "Task and project connections"}
            </Button>
            {showDetails ? (
              <div className={styles.connections}>
                <SelectField
                  label="About a task"
                  value={taskId}
                  onChange={(event) => setTaskId(event.target.value)}
                >
                  <option value="">None</option>
                  {taskOptions.map((task) => (
                    <option key={task.id} value={task.id}>
                      {task.title}
                    </option>
                  ))}
                  {taskId && !taskOptions.some((task) => task.id === taskId) ? (
                    <option value={taskId}>A linked task</option>
                  ) : null}
                </SelectField>
                <SelectField
                  label="About a project"
                  value={projectId}
                  onChange={(event) => setProjectId(event.target.value)}
                >
                  <option value="">None</option>
                  {projectOptions.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                  {projectId && !projectOptions.some((project) => project.id === projectId) ? (
                    <option value={projectId}>Linked project</option>
                  ) : null}
                </SelectField>
                {tasks.status === "error" || projects.status === "error" ? (
                  <Notice role="alert">
                    Connections could not load. Existing links are kept; try again when connected.
                  </Notice>
                ) : null}
              </div>
            ) : null}
          </div>

          {problem ? <Notice role="alert">{problem}</Notice> : null}

          <div className={styles.actions}>
            <Button type="submit" disabled={busy} data-testid="entry-save">
              {busy ? "Saving…" : isNew ? "Save entry" : "Save changes"}
            </Button>
            <Link href={backTo} className="fz-button fz-button--quiet" onClick={cancel}>
              Cancel
            </Link>
            <span role="status" aria-live="polite">
              {busy ? "Saving your entry" : dirty ? "Unsaved changes" : ""}
            </span>
          </div>

          {entry ? (
            <section className="fz-stack" aria-label="Delete">
              {confirmingDelete ? (
                <div className="fz-row">
                  <Button
                    onClick={() => void remove()}
                    disabled={busy}
                    data-testid="entry-delete-confirm"
                  >
                    Yes, delete it
                  </Button>
                  <Button variant="quiet" onClick={() => setConfirmingDelete(false)}>
                    Keep it
                  </Button>
                </div>
              ) : (
                <div>
                  <Button
                    variant="quiet"
                    onClick={() => setConfirmingDelete(true)}
                    data-testid="entry-delete"
                  >
                    Delete this
                  </Button>
                </div>
              )}
            </section>
          ) : null}
        </form>
      </div>
    </WorkspaceFrame>
  );
}
