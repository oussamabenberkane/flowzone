"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { SearchResultView } from "@/shared/views";
import type { SearchAdapter } from "@/ui/workspace/contracts";
import { api, messageFor } from "@/ui/api/client";
import { useOnline } from "@/ui/offline/connection";
import { Button, LoadingLine, Notice, Sheet, TextField } from "@/ui/primitives";
import { IconSearch } from "@/ui/icons";
import { useQuickAdd } from "./quick-add";
import { scheduleSearch } from "@/ui/workspace/search-request";

// Existing transport bridge only. 02 supplies physical AbortSignal support centrally.
// Search below also cancels logically, including when an adapter ignores its signal.
const existingSearch: SearchAdapter = (q) =>
  api.get<SearchResultView>("/api/search", { q, limit: 20 });
const DESTINATIONS = [
  ["Today", "/today"],
  ["Inbox", "/inbox"],
  ["Projects", "/projects"],
  ["Notes", "/notes"],
  ["Settings", "/settings"],
  ["New note", "/notes/new?kind=note"],
  ["Journal entry", "/notes/new?kind=journal"],
] as const;

export function WorkspaceTools({ search = existingSearch }: { search?: SearchAdapter }) {
  const [panel, setPanel] = useState<"search" | "commands" | null>(null);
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
        setPanel(event.shiftKey ? "commands" : "search");
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const close = () => setPanel(null);
  return (
    <>
      <Button
        small
        variant="quiet"
        onClick={() => setPanel("search")}
        aria-keyshortcuts="Control+K Meta+K"
      >
        <IconSearch width={18} height={18} /> Search
      </Button>
      <Button
        small
        variant="quiet"
        onClick={() => setPanel("commands")}
        aria-keyshortcuts="Control+Shift+K Meta+Shift+K"
      >
        Commands
      </Button>
      <Sheet
        open={panel !== null}
        title={panel === "commands" ? "Commands" : "Search"}
        onClose={close}
      >
        {panel === "search" ? <WorkspaceSearch search={search} onNavigate={close} /> : null}
        {panel === "commands" ? (
          <CommandList
            onNavigate={close}
            onCapture={() => {
              close();
              // Let the native dialog return focus before opening the existing capture sheet.
              requestAnimationFrame(() => capture.open());
            }}
          />
        ) : null}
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
}: {
  search: SearchAdapter;
  onNavigate: () => void;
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
  return (
    <div className="fz-stack">
      <TextField
        label="Search tasks, notes and journal"
        value={query}
        maxLength={200}
        onChange={(event) => setQuery(event.target.value)}
        type="search"
        hint="Search your saved content. Ctrl or ⌘ K opens Search."
      />
      {!online ? (
        <Notice role="status">
          Search needs a connection. Your query stays here; capture is still available offline.
        </Notice>
      ) : !term ? (
        <p className="fz-muted">Find a task by its title, or words in a note or journal entry.</p>
      ) : !current || current.status === "loading" ? (
        <LoadingLine label="Searching your workspace…" />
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
            Try search again
          </Button>
        </>
      ) : (
        <div className="fz-search-results">
          <p role="status">
            {current.results.tasks.length + current.results.entries.length === 0
              ? "No matches. Try a different word or a shorter phrase."
              : `${current.results.tasks.length} tasks and ${current.results.entries.length} entries found.`}
          </p>
          <section aria-labelledby="fz-search-tasks">
            <h3 id="fz-search-tasks">Tasks</h3>
            {current.results.tasks.length ? (
              <ul>
                {current.results.tasks.map((task) => (
                  <li key={task.id}>
                    <Link href={`/tasks/${encodeURIComponent(task.id)}`} onClick={onNavigate}>
                      <span>{task.title}</span>
                      <small>
                        {task.status === "completed"
                          ? "Completed"
                          : task.status === "in_progress"
                            ? "In progress"
                            : "Ready"}
                      </small>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="fz-muted">No matching tasks.</p>
            )}
          </section>
          <section aria-labelledby="fz-search-entries">
            <h3 id="fz-search-entries">Notes and journal</h3>
            {current.results.entries.length ? (
              <ul>
                {current.results.entries.map((entry) => (
                  <li key={entry.id}>
                    <Link href={`/notes/${encodeURIComponent(entry.id)}`} onClick={onNavigate}>
                      <span>{entry.title || entry.body.slice(0, 100) || "Untitled entry"}</span>
                      <small>
                        {entry.kind === "journal" ? "Journal" : "Note"} · {entry.entryDate}
                      </small>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="fz-muted">No matching notes or journal entries.</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function CommandList({ onNavigate, onCapture }: { onNavigate: () => void; onCapture: () => void }) {
  const [filter, setFilter] = useState("");
  const matches = (name: string) => name.toLowerCase().includes(filter.trim().toLowerCase());
  const destinations = DESTINATIONS.filter(([label]) => matches(label));
  return (
    <div className="fz-stack">
      <TextField
        label="Find a command"
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
        hint="Navigate or capture. Commands never run AI actions. Use Tab to choose, then Enter."
      />
      <ul className="fz-command-list">
        {matches("Capture a task") ? (
          <li>
            <Button variant="soft" onClick={onCapture}>
              Capture a task
            </Button>
          </li>
        ) : null}
        {destinations.map(([label, href]) => (
          <li key={href}>
            <Link href={href} onClick={onNavigate}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
      {!destinations.length && !matches("Capture a task") ? (
        <p role="status">No matching commands. Try Today, Notes or Capture.</p>
      ) : null}
    </div>
  );
}
