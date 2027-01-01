"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { SearchResultView } from "@/shared/views";
import type { SearchAdapter } from "@/ui/workspace/contracts";
import { api, messageFor } from "@/ui/api/client";
import { useOnline } from "@/ui/offline/connection";
import { Button, IconButton, LoadingLine, Notice, Sheet, TextField, Tile } from "@/ui/primitives";
import {
  IconDrop,
  IconEddy,
  IconGear,
  IconJournal,
  IconPlus,
  IconQuit,
  IconSearch,
  IconTasks,
  IconToday,
} from "@/ui/icons";
import { TaskPicture } from "@/ui/art/pictures";
import { useQuickAdd } from "./quick-add";
import { scheduleSearch } from "@/ui/workspace/search-request";

// Existing transport bridge only. 02 supplies physical AbortSignal support centrally.
// Search below also cancels logically, including when an adapter ignores its signal.
const existingSearch: SearchAdapter = (q) =>
  api.get<SearchResultView>("/api/search", { q, limit: 20 });
const DESTINATIONS = [
  ["Today", "/today", IconToday],
  ["Tasks", "/tasks", IconTasks],
  ["Journal", "/journal", IconJournal],
  ["Quit", "/quit", IconQuit],
  ["Ride out an urge", "/quit/urge", IconEddy],
  ["Urgent help", "/quit/help", IconDrop],
  ["Settings", "/settings", IconGear],
] as const;

export function WorkspaceTools({ search = existingSearch }: { search?: SearchAdapter }) {
  const [open, setOpen] = useState(false);
  const capture = useQuickAdd();
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      // Never stack global dialogs or intercept a writing surface's own shortcuts.
      if (event.defaultPrevented || event.isComposing || document.querySelector("dialog[open]"))
        return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.closest("input, textarea, select"))
      )
        return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const close = () => setOpen(false);
  return (
    <>
      <IconButton
        label="Search"
        data-tip="Search or go to (Ctrl K)"
        onClick={() => setOpen(true)}
        aria-keyshortcuts="Control+K Meta+K"
      >
        <IconSearch />
      </IconButton>
      <Sheet open={open} title="Search" onClose={close} testId="search-sheet">
        <WorkspaceSearch
          search={search}
          onNavigate={close}
          onCapture={() => {
            close();
            // Let the native dialog return focus before opening the Add card.
            requestAnimationFrame(() => capture.open());
          }}
        />
      </Sheet>
    </>
  );
}

type SearchState =
  | { query: string; status: "loading" }
  | { query: string; status: "ready"; results: SearchResultView }
  | { query: string; status: "error"; message: string };

function WorkspaceSearch({
  search,
  onNavigate,
  onCapture,
}: {
  search: SearchAdapter;
  onNavigate: () => void;
  onCapture: () => void;
}) {
  const [query, setQuery] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<SearchState | null>(null);
  const online = useOnline();
  const term = query.trim();
  useEffect(() => {
    if (!term || !online) return;
    return scheduleSearch({
      query: term,
      search,
      onLoading: () => setState({ query: term, status: "loading" }),
      onResults: (results) => setState({ query: term, status: "ready", results }),
      onError: (error) => setState({ query: term, status: "error", message: messageFor(error) }),
    });
  }, [term, search, attempt, online]);

  const current = state?.query === term ? state : null;
  const matches = (label: string) => label.toLowerCase().includes(term.toLowerCase());
  const places = DESTINATIONS.filter(([label]) => matches(label));
  const tasks = current?.status === "ready" ? current.results.tasks : [];
  const entries = current?.status === "ready" ? current.results.entries : [];
  return (
    <>
      <TextField
        label="Tasks, journal or a page"
        value={query}
        maxLength={200}
        onChange={(event) => setQuery(event.target.value)}
        type="search"
        autoFocus
      />
      {places.length > 0 || matches("Add something") ? (
        <ul className="fz-tiles fz-tiles--small" aria-label="Go to">
          {matches("Add something") ? (
            <li>
              <Tile icon={<IconPlus />} label="Add something" onClick={onCapture} />
            </li>
          ) : null}
          {places.map(([label, href, Icon]) => (
            <li key={href}>
              <Link href={href} className="fz-tile" onClick={onNavigate}>
                <span className="fz-tile-icon">
                  <Icon />
                </span>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {!term ? null : !online ? (
        <Notice role="status">Search needs a connection.</Notice>
      ) : !current || current.status === "loading" ? (
        <LoadingLine label="Searching…" />
      ) : current.status === "error" ? (
        <>
          <Notice tone="problem" role="alert">
            {current.message}
          </Notice>
          <Button
            variant="line"
            onClick={() => {
              setState(null);
              setAttempt((value) => value + 1);
            }}
          >
            Try again
          </Button>
        </>
      ) : (
        <div className="fz-search-results">
          <p
            role="status"
            className={tasks.length + entries.length > 0 ? "fz-visually-hidden" : ""}
          >
            {tasks.length + entries.length === 0
              ? "Nothing in tasks or journal. Try a shorter word."
              : `${tasks.length} tasks and ${entries.length} entries found.`}
          </p>
          {tasks.length > 0 ? (
            <section aria-labelledby="fz-search-tasks">
              <h3 id="fz-search-tasks">Tasks</h3>
              <ul>
                {tasks.map((task) => (
                  <li key={task.id}>
                    <Link
                      href={`/tasks/${encodeURIComponent(task.id)}`}
                      onClick={onNavigate}
                      className="fz-search-task"
                    >
                      <span className="fz-task-picture">
                        <TaskPicture title={task.title} />
                      </span>
                      <span>{task.title}</span>
                      {task.status === "completed" ? <small>Done</small> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {entries.length > 0 ? (
            <section aria-labelledby="fz-search-entries">
              <h3 id="fz-search-entries">Journal</h3>
              <ul>
                {entries.map((entry) => (
                  <li key={entry.id}>
                    <Link href={`/journal/${encodeURIComponent(entry.id)}`} onClick={onNavigate}>
                      <span>{entry.title || entry.body.slice(0, 100) || "Untitled entry"}</span>
                      <small>{entry.entryDate}</small>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </>
  );
}
