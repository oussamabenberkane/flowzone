"use client";

/**
 * Notes and journal: one kind of entry, two ways in. A note is for keeping something. A journal
 * entry is for how a day went. Both are the same record with a different kind, and both can be
 * linked to a task or a project.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import type { EntryKind, EntryView, ProjectView, TaskView } from "@/shared/views";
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
  ChoiceGroup,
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
import styles from "./notes.module.css";
import { EntryRequestKey } from "./request-key";

export type Filter = "all" | EntryKind;
const listHref = (filter: Filter) => (filter === "all" ? "/notes" : `/notes?filter=${filter}`);

export function NotesScreen({ initialFilter = "all" }: { initialFilter?: Filter }) {
  const today = useToday();
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>(initialFilter);
  const [offset, setOffset] = useState(0);
  const query = useQuery(`entries:list:${filter}:${offset}`, () =>
    listEntries({ kind: filter === "all" ? undefined : filter, limit: 50, offset }),
  );
  const entries = query.data?.entries ?? [];
  function changeFilter(next: Filter) {
    setFilter(next);
    setOffset(0);
    router.replace(listHref(next), { scroll: false });
  }

  return (
    <div className={styles.index}>
      <ScreenTitle title="Notes" detail="A quiet place for notes and your journal." />

      <div className={styles.create}>
        <Link
          href={`/notes/new?kind=note&from=${filter}`}
          className={styles.createLink}
          data-testid="new-note"
        >
          <strong>New note</strong>
          <span className="fz-muted" style={{ fontSize: "var(--text-sm)" }}>
            Write something down
          </span>
        </Link>
        <Link
          href={`/notes/new?kind=journal&from=${filter}`}
          className={styles.createLink}
          data-testid="new-journal"
        >
          <strong>Journal entry</strong>
          <span className="fz-muted" style={{ fontSize: "var(--text-sm)" }}>
            Write about your day
          </span>
        </Link>
      </div>

      <ChoiceGroup<Filter>
        legend="Show"
        name="notes-filter"
        testId="notes-filter"
        value={filter}
        onChange={changeFilter}
        options={[
          { value: "all", label: "All" },
          { value: "note", label: "Notes" },
          { value: "journal", label: "Journal" },
        ]}
      />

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
          <EmptyState
            title={
              filter === "all"
                ? "Nothing written yet."
                : `No ${filter === "note" ? "notes" : "journal entries"} here yet.`
            }
          >
            {filter === "all"
              ? "Jot down a thought or write a line about your day."
              : "Try All to see everything you have written."}
          </EmptyState>
        ) : null}
        {entries.length > 0 ? (
          <ul className={styles.entries} data-testid="notes-list">
            {entries.map((entry) => (
              <li key={entry.id}>
                <Link href={`/notes/${entry.id}?from=${filter}`} className={styles.entryLink}>
                  <span style={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                    {entry.title ||
                      entry.body
                        .split("\n")
                        .find((line) => line.trim())
                        ?.slice(0, 100) ||
                      "Untitled"}
                  </span>
                  <span className="fz-task-meta">
                    {entry.kind === "journal" ? "Journal" : "Note"},{" "}
                    {dayLabel(entry.entryDate, today)}
                    {entry.taskId || entry.projectId ? ", linked" : ""}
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
  kind: EntryKind;
  taskId?: string | null;
  projectId?: string | null;
  entryDate?: string | null;
  from?: Filter;
}

/** Create a note or journal entry (mode "new"), or edit an existing one (mode "edit"). */
export function EntryForm({ entryId, start }: { entryId: string | null; start: EntryFormStart }) {
  const existing = useQuery(entryId ? `entry:${entryId}` : null, () => getEntry(entryId ?? ""));
  if (entryId && !existing.data) {
    if (existing.status === "error") {
      return (
        <EmptyState
          title="We couldn't find that."
          action={
            <Link href={listHref(start.from ?? "all")} className="fz-button fz-button--small">
              Back to notes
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
      // example a journal entry right after a note) never reuses the first one's form state
      // and request id, which the server would treat as a retry and silently drop.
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

  const [kind, setKind] = useState<EntryKind>(entry?.kind ?? start.kind);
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
  const [showPrompts, setShowPrompts] = useState(false);

  const isNew = entry === null;
  const isJournal = kind === "journal";
  const heading = isNew
    ? isJournal
      ? "New journal entry"
      : "New note"
    : isJournal
      ? "Journal entry"
      : "Note";
  const taskOptions: TaskView[] = tasks.data?.tasks ?? [];
  const projectOptions: ProjectView[] = projects.data?.projects ?? [];
  const backTo = listHref(start.from ?? "all");
  const dirty =
    kind !== (entry?.kind ?? start.kind) ||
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
      kind,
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
        const created = await createEntry({ ...values, clientRequestId: idempotencyKey });
        createdOnServer = true;
        if (
          created.body !== values.body ||
          created.title !== values.title ||
          created.kind !== values.kind ||
          created.taskId !== values.taskId ||
          created.projectId !== values.projectId ||
          (values.entryDate && created.entryDate !== values.entryDate)
        ) {
          await updateEntry(created.id, values);
        }
      }
      requestId.release();
      await invalidate("entries", "notes", "task:", "tasks:");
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
        await saveCapture({ entry: values, clientRequestId: idempotencyKey });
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
      await invalidate("entries", "notes");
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
          Back to notes
        </Link>
        <form onSubmit={save} className={styles.form} data-testid="entry-form">
          <ScreenTitle
            title={heading}
            detail={
              isJournal ? "Write freely. Prompts are optional." : "A place to keep what matters."
            }
          />

          <ChoiceGroup<EntryKind>
            legend="Type"
            name="entry-kind"
            testId="entry-kind"
            value={kind}
            onChange={setKind}
            options={[
              { value: "note", label: "Note" },
              { value: "journal", label: "Journal" },
            ]}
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
              label={isJournal ? "Journal entry" : "Your note"}
              hint="Plain text. Your spacing and line breaks are kept."
              value={body}
              maxLength={20000}
              rows={12}
              onChange={(event) => setBody(event.target.value)}
              data-testid="entry-body"
            />
          </div>

          {isJournal ? (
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
                  {[
                    "What is on your mind today?",
                    "What felt easier than expected?",
                    "What would you like to remember?",
                  ].map((prompt) => (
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
            </div>
          ) : null}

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
