"use client";

/**
 * The journal: a box to write in right away, the weather of the last days, and everything written
 * before. An entry can be linked to a task or a project, or written for a quitting plan.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { addDays } from "@/shared/calendar";
import { MOOD_LABEL } from "@/shared/mood";
import type { EntryView, ProjectView, TaskView } from "@/shared/views";
import { messageFor } from "@/ui/api/client";
import { deleteEntry, getEntry, listEntries, listProjects, listTasks } from "@/ui/api/resources";
import { Picture, Weather } from "@/ui/art/pictures";
import { invalidate, useQuery } from "@/ui/data/query";
import { dayLabel, WEEKDAY_NAMES, weekdayIndex } from "@/ui/format";
import { IconBack } from "@/ui/icons";
import {
  Button,
  EmptyState,
  LoadingLine,
  Notice,
  ScreenTitle,
  SelectField,
  TextField,
} from "@/ui/primitives";
import { useToast } from "@/ui/toast";
import { useToday } from "@/ui/today/today-data";
import { useWorkspacePresence } from "@/ui/world/use-workspace-presence";
import { EntryComposer } from "./entry-composer";
import styles from "./journal.module.css";
import { useEntryDraft, type EntryStart } from "./use-entry-draft";

const PAGE = 50;
const WEATHER_DAYS = 7;

/** The first words of an entry, for lists. */
export const entryHeading = (entry: Pick<EntryView, "title" | "body" | "mood">) =>
  entry.title ||
  entry.body
    .split("\n")
    .find((line) => line.trim())
    ?.slice(0, 100) ||
  (entry.mood ? `${MOOD_LABEL[entry.mood]} day` : "Untitled");

export function JournalScreen() {
  // Done clears the box for the next thing.
  const [round, setRound] = useState(0);
  const [writing, setWriting] = useState<string | null>(null);
  return (
    <div className={styles.index}>
      <ScreenTitle title="Journal" />
      <WriteHere
        key={round}
        onEntry={setWriting}
        onDone={() => {
          setWriting(null);
          setRound(round + 1);
        }}
      />
      <WeatherStrip />
      <Entries hidden={writing} />
    </div>
  );
}

function WriteHere({
  onEntry,
  onDone,
}: {
  /** Tells which entry is being written, so the list below does not show it twice. */
  onEntry: (id: string | null) => void;
  onDone: () => void;
}) {
  useWorkspacePresence("writing");
  const draft = useEntryDraft(null, {});
  useEffect(() => onEntry(draft.id), [draft.id, onEntry]);
  return (
    <div className="fz-card">
      <EntryComposer draft={draft} onDone={onDone} />
    </div>
  );
}

/** The last week as weather, once any of it was noted. The newest entry of a day speaks for it. */
function WeatherStrip() {
  const today = useToday();
  const from = today ? addDays(today, 1 - WEATHER_DAYS) : undefined;
  const recent = useQuery(today ? `entries:weather:${today}` : null, () =>
    listEntries({ from, to: today ?? undefined, limit: PAGE }),
  ).data?.entries;
  if (!today || !from || !recent?.some((entry) => entry.mood)) return null;
  return (
    <ol className={styles.week} aria-label="The weather of your last days" data-testid="weather">
      {Array.from({ length: WEATHER_DAYS }, (_, index) => addDays(from, index)).map((day) => {
        const mood = recent.find((entry) => entry.entryDate === day && entry.mood)?.mood;
        return (
          <li key={day}>
            {mood ? <Weather mood={mood} /> : <span className={styles.noWeather} />}
            <span aria-hidden="true">
              {day === today ? "Today" : WEEKDAY_NAMES[weekdayIndex(day)]}
            </span>
            <span className="fz-visually-hidden">
              {dayLabel(day, today)}: {mood ? MOOD_LABEL[mood] : "nothing noted"}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Entries({ hidden }: { hidden: string | null }) {
  const today = useToday();
  const [offset, setOffset] = useState(0);
  const query = useQuery(`entries:list:${offset}`, () => listEntries({ limit: PAGE, offset }));
  const entries = (query.data?.entries ?? []).filter((entry) => entry.id !== hidden);

  return (
    <section className={styles.library} aria-label="Written before">
      {query.status === "loading" && !query.data ? <LoadingLine /> : null}
      {query.status === "error" ? (
        <Notice role="alert">
          {messageFor(query.error)}{" "}
          <Button variant="quiet" onClick={() => void query.refresh()}>
            Try again
          </Button>
        </Notice>
      ) : null}
      {entries.length > 0 ? (
        <ul className={styles.entries} data-testid="journal-list">
          {entries.map((entry) => {
            const heading = entryHeading(entry);
            const rest = entry.title ? entry.body : entry.body.trim().slice(heading.length);
            return (
              <li key={entry.id}>
                <Link href={`/journal/${entry.id}`} className={styles.entryLink}>
                  <span className={styles.entryPicture}>
                    {entry.mood ? <Weather mood={entry.mood} /> : <Picture kind="pen" />}
                  </span>
                  <span className={styles.entryWords}>
                    <strong>{heading}</strong>
                    {rest.trim() ? <span>{rest.trim().slice(0, 160)}</span> : null}
                    <small>
                      {dayLabel(entry.entryDate, today)}
                      {entry.quitPlanId
                        ? ", for a quitting plan"
                        : entry.taskId
                          ? ", about a task"
                          : entry.projectId
                            ? ", about a project"
                            : ""}
                    </small>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
      {query.data && (offset > 0 || query.data.hasMore) ? (
        <div className={styles.pagination}>
          <Button
            variant="quiet"
            disabled={offset === 0}
            onClick={() => setOffset(Math.max(0, offset - PAGE))}
          >
            Newer
          </Button>
          <span>Page {Math.floor(offset / PAGE) + 1}</span>
          <Button
            variant="quiet"
            disabled={!query.data.hasMore}
            onClick={() => setOffset(offset + PAGE)}
          >
            Older
          </Button>
        </div>
      ) : null}
    </section>
  );
}

/** Writes a new entry (`entryId` null) or edits an existing one, on a page of its own. */
export function EntryForm({ entryId, start = {} }: { entryId: string | null; start?: EntryStart }) {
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
    <EntryPage
      // A new entry is keyed by its entry point, so a second new entry started in the app (for
      // example from another task) never reuses the first one's words and request id, which the
      // server would treat as a retry and silently drop.
      key={existing.data ? existing.data.id : `new:${JSON.stringify(start)}`}
      entry={existing.data ?? null}
      start={start}
    />
  );
}

function EntryPage({ entry, start }: { entry: EntryView | null; start: EntryStart }) {
  useWorkspacePresence("writing");
  const router = useRouter();
  const today = useToday();
  const draft = useEntryDraft(entry, start);
  const { fields, set } = draft;
  const tasks = useQuery("tasks:open", () => listTasks({ status: "open", limit: 100 }));
  const projects = useQuery("projects", listProjects);
  const taskOptions: TaskView[] = tasks.data?.tasks ?? [];
  const projectOptions: ProjectView[] = projects.data?.projects ?? [];
  const quitPlanId = entry ? entry.quitPlanId : (start.quitPlanId ?? null);
  const backTo = quitPlanId
    ? `/quit/${quitPlanId}`
    : start.taskId
      ? `/tasks/${start.taskId}`
      : "/journal";

  // Leaving saves by itself, except for a change to a saved entry without a connection.
  const { atRisk } = draft;
  useEffect(() => {
    if (!atRisk) return;
    function guard(event: globalThis.MouseEvent) {
      if (!(event.target instanceof Element) || !event.target.closest("a[href]")) return;
      if (window.confirm("You're offline, so this change would be lost. Leave anyway?")) return;
      event.preventDefault();
      event.stopPropagation();
    }
    document.addEventListener("click", guard, true);
    return () => document.removeEventListener("click", guard, true);
  }, [atRisk]);

  return (
    <div className={styles.editor}>
      <Link href={backTo} className="fz-button fz-button--quiet fz-button--small">
        <IconBack width={20} height={20} aria-hidden="true" />
        {quitPlanId ? "Your plan" : start.taskId ? "The task" : "Journal"}
      </Link>
      <h1 className="fz-visually-hidden">{entry ? "Journal entry" : "New entry"}</h1>
      <div className="fz-card">
        <EntryComposer
          draft={draft}
          label={entry ? "Your entry" : undefined}
          quitPlanId={quitPlanId}
          autoFocus={entry === null}
          onDone={() => router.push(backTo)}
        >
          <details className="fz-fold" open={entry?.title ? true : undefined}>
            <summary>Title, date and links</summary>
            <div className="fz-two">
              <TextField
                label="Title"
                value={fields.title}
                maxLength={200}
                onChange={(event) => set("title", event.target.value)}
                data-testid="entry-title"
              />
              <TextField
                label="Date"
                type="date"
                value={fields.entryDate || (today ?? "")}
                onChange={(event) => {
                  // Half a date is not a date yet.
                  if (event.target.value >= "1900-01-01") set("entryDate", event.target.value);
                }}
                data-testid="entry-date"
              />
              <SelectField
                label="About a task"
                value={fields.taskId}
                onChange={(event) => set("taskId", event.target.value)}
              >
                <option value="">None</option>
                {taskOptions.map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.title}
                  </option>
                ))}
                {fields.taskId && !taskOptions.some((task) => task.id === fields.taskId) ? (
                  <option value={fields.taskId}>A linked task</option>
                ) : null}
              </SelectField>
              <SelectField
                label="About a project"
                value={fields.projectId}
                onChange={(event) => set("projectId", event.target.value)}
              >
                <option value="">None</option>
                {projectOptions.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
                {fields.projectId &&
                !projectOptions.some((project) => project.id === fields.projectId) ? (
                  <option value={fields.projectId}>A linked project</option>
                ) : null}
              </SelectField>
            </div>
            {tasks.status === "error" || projects.status === "error" ? (
              <Notice role="alert">
                Tasks and projects could not load. What is linked already is kept.
              </Notice>
            ) : null}
          </details>
        </EntryComposer>
      </div>
      {entry ? (
        <DeleteEntry
          id={entry.id}
          onDelete={() => draft.stop()}
          onDeleted={() => router.push(backTo)}
        />
      ) : null}
    </div>
  );
}

function DeleteEntry({
  id,
  onDelete,
  onDeleted,
}: {
  id: string;
  onDelete: () => void;
  onDeleted: () => void;
}) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    try {
      await deleteEntry(id);
      onDelete();
      await invalidate("entries");
      toast.show("Deleted.");
      onDeleted();
    } catch (error) {
      toast.show(messageFor(error), { tone: "problem" });
      setBusy(false);
    }
  }

  return confirming ? (
    <div className="fz-row">
      <span>Delete this entry for good?</span>
      <Button onClick={() => void remove()} disabled={busy} data-testid="entry-delete-confirm">
        Yes, delete it
      </Button>
      <Button variant="quiet" onClick={() => setConfirming(false)}>
        Keep it
      </Button>
    </div>
  ) : (
    <Button variant="quiet" small onClick={() => setConfirming(true)} data-testid="entry-delete">
      Delete this entry
    </Button>
  );
}
