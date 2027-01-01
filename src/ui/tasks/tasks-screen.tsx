"use client";

/**
 * Tasks: everything still to do in one place. Each project is an island across the top, greener
 * the more of it is finished; tapping one shows only its tasks. The choice is in the address, so
 * Back works and a project can be bookmarked. Removing a project keeps its tasks and entries.
 */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { ProjectView } from "@/shared/views";
import { messageFor } from "@/ui/api/client";
import { createProject, deleteProject, listProjects, updateProject } from "@/ui/api/resources";
import { Archipelago, Island, NewIsland, Raft } from "@/ui/art/pictures";
import { invalidate, useQuery } from "@/ui/data/query";
import { IconMore } from "@/ui/icons";
import { Button, IconButton, Notice, ScreenTitle, Sheet, TextField } from "@/ui/primitives";
import { useToast } from "@/ui/toast";
import { useToday } from "@/ui/today/today-data";
import { PagedTasks } from "./paged-tasks";
import { grownOf, NO_PROJECT, tasksHref } from "./project-filter";
import styles from "./tasks.module.css";

export function TasksScreen() {
  const router = useRouter();
  const today = useToday();
  const chosen = useSearchParams().get("project");
  const projects = useQuery("projects", listProjects);
  const list = projects.data?.projects ?? [];
  const project = list.find((item) => item.id === chosen);
  const [status, setStatus] = useState<"open" | "completed">("open");
  const [card, setCard] = useState<"new" | "edit" | null>(null);
  // A project that is gone, or was never ours, falls back to everything.
  const filter = project ? project.id : chosen === NO_PROJECT ? NO_PROJECT : null;
  const unknown = chosen !== null && filter === null && projects.status === "ready";

  const current = useRef<HTMLLIElement>(null);
  useEffect(() => {
    current.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [filter]);

  const islands = [
    { key: null, name: "All", note: null, picture: <Archipelago /> },
    ...list.map((item) => ({
      key: item.id,
      name: item.name,
      note: leftIn(item),
      picture: <Island grown={grownOf(item)} />,
    })),
    ...(list.length > 0
      ? [{ key: NO_PROJECT, name: "No project", note: null, picture: <Raft /> }]
      : []),
  ];

  return (
    <>
      <ScreenTitle title="Tasks" />
      <nav aria-label="Projects">
        <ul className={styles.islands} data-testid="project-list">
          {islands.map(({ key, name, note, picture }) => (
            <li key={key ?? "all"} ref={key === filter ? current : undefined}>
              <Link
                href={tasksHref(key)}
                replace
                scroll={false}
                className={styles.island}
                aria-current={key === filter ? "true" : undefined}
              >
                {picture}
                <span>{name}</span>
                {note ? <small>{note}</small> : null}
              </Link>
            </li>
          ))}
          <li>
            <button
              type="button"
              className={styles.island}
              onClick={() => setCard("new")}
              data-testid="project-new"
            >
              <NewIsland />
              <span>New project</span>
            </button>
          </li>
        </ul>
      </nav>
      {projects.status === "error" ? (
        <Notice role="alert">
          {messageFor(projects.error)}{" "}
          <Button variant="line" small onClick={() => void projects.refresh()}>
            Try again
          </Button>
        </Notice>
      ) : null}
      {unknown ? <Notice>That project is gone. Here is everything.</Notice> : null}

      <div className={styles.bar}>
        <h2>{project?.name ?? (filter === NO_PROJECT ? "No project" : "All tasks")}</h2>
        <div>
          <div className="fz-view-switch" role="group" aria-label="Show">
            {(["open", "completed"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={status === value}
                onClick={() => setStatus(value)}
              >
                {value === "open" ? "To do" : "Done"}
              </button>
            ))}
          </div>
          {project ? (
            <IconButton
              label="Rename or remove this project"
              onClick={() => setCard("edit")}
              data-testid="project-more"
            >
              <IconMore />
            </IconButton>
          ) : null}
        </div>
      </div>

      {/* Wait for the projects before deciding that the one in the address is gone. */}
      {chosen !== null && filter === null && projects.status === "loading" ? null : (
        <PagedTasks
          key={`${filter}:${status}`}
          projectId={filter}
          status={status}
          today={today}
          nameOf={(id) => (filter === null ? list.find((item) => item.id === id)?.name : undefined)}
        />
      )}

      <Sheet
        open={card === "new"}
        onClose={() => setCard(null)}
        title="New project"
        figure={<Island grown={0} />}
        testId="project-sheet"
      >
        <NewProject
          onDone={(id) => {
            setCard(null);
            router.replace(tasksHref(id), { scroll: false });
          }}
        />
      </Sheet>
      <Sheet
        open={card === "edit" && project !== undefined}
        onClose={() => setCard(null)}
        title={project?.name ?? "Project"}
        figure={project ? <Island grown={grownOf(project)} /> : undefined}
        startTyping={false}
        testId="project-edit-sheet"
      >
        {project ? (
          <EditProject
            key={project.id}
            project={project}
            onDone={() => setCard(null)}
            onRemoved={() => {
              setCard(null);
              router.replace(tasksHref(null), { scroll: false });
            }}
          />
        ) : null}
      </Sheet>
    </>
  );
}

function leftIn({ taskCounts }: ProjectView): string {
  const open = taskCounts?.open ?? 0;
  if (open > 0) return `${open} left`;
  return taskCounts?.completed ? "All done" : "Empty";
}

function NewProject({ onDone }: { onDone: (id: string) => void }) {
  const [name, setName] = useState("");
  const [requestId] = useState(() => crypto.randomUUID());
  const { busy, problem, run } = useAction();

  function add(event: FormEvent) {
    event.preventDefault();
    const value = name.trim();
    if (!value) return;
    void run(async () => {
      const project = await createProject({ name: value, clientRequestId: requestId });
      await invalidate("projects");
      onDone(project.id);
    });
  }

  return (
    <form className="fz-sheet-body" onSubmit={add}>
      <TextField
        label="What is it called?"
        value={name}
        maxLength={80}
        onChange={(event) => setName(event.target.value)}
        placeholder="For example, Home"
        data-testid="project-name-input"
      />
      {problem ? <Notice role="alert">{problem}</Notice> : null}
      <Button type="submit" disabled={busy || !name.trim()} data-testid="project-add">
        Add project
      </Button>
    </form>
  );
}

function EditProject({
  project,
  onDone,
  onRemoved,
}: {
  project: ProjectView;
  onDone: () => void;
  onRemoved: () => void;
}) {
  const toast = useToast();
  const [name, setName] = useState(project.name);
  const [confirming, setConfirming] = useState(false);
  const { busy, problem, run } = useAction();

  function rename(event: FormEvent) {
    event.preventDefault();
    const value = name.trim();
    if (!value || value === project.name) return onDone();
    void run(async () => {
      await updateProject(project.id, { name: value });
      await invalidate("projects");
      toast.show("Renamed.");
      onDone();
    });
  }

  function remove() {
    void run(async () => {
      await deleteProject(project.id);
      await invalidate("projects", "tasks", "entries", "today");
      toast.show(`Removed ${project.name}. Its tasks are still here.`);
      onRemoved();
    });
  }

  return (
    <>
      <form className="fz-row fz-row--end" onSubmit={rename}>
        <TextField
          label="Name"
          value={name}
          maxLength={80}
          onChange={(event) => setName(event.target.value)}
        />
        <Button type="submit" variant="line" disabled={busy || !name.trim()}>
          Save name
        </Button>
      </form>
      {confirming ? (
        <div className="fz-stack">
          <p>Remove “{project.name}”? Its tasks and journal entries stay, without a project.</p>
          <div className="fz-row">
            <Button disabled={busy} onClick={remove} data-testid="project-delete-confirm">
              Yes, remove it
            </Button>
            <Button variant="quiet" onClick={() => setConfirming(false)}>
              Keep it
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <Button variant="quiet" onClick={() => setConfirming(true)} data-testid="project-delete">
            Remove this project
          </Button>
        </div>
      )}
      {problem ? <Notice role="alert">{problem}</Notice> : null}
    </>
  );
}

/** One request at a time, with what went wrong in words. */
function useAction() {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  return {
    busy,
    problem,
    async run(action: () => Promise<void>) {
      if (pending.current) return;
      pending.current = true;
      setBusy(true);
      setProblem(null);
      try {
        await action();
      } catch (error) {
        setProblem(messageFor(error));
      } finally {
        pending.current = false;
        setBusy(false);
      }
    },
  };
}
