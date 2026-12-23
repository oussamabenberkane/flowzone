"use client";

/**
 * Projects: a flat set of named areas (Work, Home). The list, and a single project with its open
 * tasks. Deleting a project keeps its tasks and journal entries; they simply lose the project name.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import type { ProjectView } from "@/shared/views";
import { messageFor } from "@/ui/api/client";
import {
  createProject,
  createTask,
  deleteProject,
  getProject,
  listProjects,
  updateProject,
} from "@/ui/api/resources";
import { invalidate, useQuery } from "@/ui/data/query";
import { Button, EmptyState, LoadingLine, Notice, ScreenTitle, TextField } from "@/ui/primitives";
import { useToast } from "@/ui/toast";
import { PagedTasks } from "@/ui/tasks/paged-tasks";
import { refreshTaskViews } from "@/ui/tasks/task-actions";
import { useToday } from "@/ui/today/today-data";

export function ProjectsScreen() {
  const toast = useToast();
  const projects = useQuery("projects", listProjects);
  const [name, setName] = useState("");
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const pending = useRef(false);

  async function add(event: FormEvent) {
    event.preventDefault();
    const value = name.trim();
    if (!value || pending.current) return;
    pending.current = true;
    setBusy(true);
    setProblem(null);
    try {
      await createProject({ name: value, clientRequestId: requestId });
      setName("");
      setRequestId(crypto.randomUUID());
      await invalidate("projects");
      toast.show(`Added ${value}`);
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const list = projects.data?.projects ?? [];

  return (
    <>
      <ScreenTitle title="Projects" detail="Optional groups for tasks that belong together." />

      <form
        onSubmit={add}
        className="fz-row"
        style={{ alignItems: "flex-end", marginBottom: "var(--space-6)" }}
      >
        <TextField
          label="New project"
          value={name}
          maxLength={80}
          onChange={(event) => setName(event.target.value)}
          placeholder="For example, Home"
          data-testid="project-name-input"
        />
        <Button
          type="submit"
          variant="line"
          disabled={busy || !name.trim()}
          data-testid="project-add"
        >
          Add project
        </Button>
      </form>
      {problem ? <Notice role="alert">{problem}</Notice> : null}

      {projects.status === "loading" && !projects.data ? (
        <LoadingLine label="Getting your projects…" />
      ) : null}
      {projects.status === "error" ? (
        <Notice role="alert">
          {messageFor(projects.error)}{" "}
          <Button variant="line" onClick={() => void projects.refresh()}>
            Try again
          </Button>
        </Notice>
      ) : null}
      {projects.status === "ready" && list.length === 0 ? (
        <EmptyState title="No projects yet.">
          Projects are optional. Add one when a few tasks belong together.
        </EmptyState>
      ) : null}

      {list.length > 0 ? (
        <ul className="fz-list fz-overview-list" data-testid="project-list">
          {list.map((project) => (
            <li key={project.id}>
              <Link href={`/projects/${project.id}`} className="fz-link-row">
                <span className="fz-project-name">{project.name}</span>
                <ProjectProgress counts={project.taskCounts} />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

/** How far along a project is, in words first. The line of water only repeats them. */
function ProjectProgress({ counts }: { counts: ProjectView["taskCounts"] }) {
  const open = counts?.open ?? 0;
  const completed = counts?.completed ?? 0;
  if (open + completed === 0) return <span className="fz-task-meta">No tasks yet</span>;
  return (
    <>
      <span className="fz-project-track" aria-hidden="true">
        <span style={{ transform: `scaleX(${completed / (open + completed)})` }} />
      </span>
      <span className="fz-task-meta">
        {open === 0 ? "All done" : `${open} open`}, {completed} finished
      </span>
    </>
  );
}

export function ProjectScreen({ id }: { id: string }) {
  const project = useQuery(`project:${id}`, () => getProject(id));

  if (!project.data) {
    if (project.status === "error") {
      return (
        <EmptyState
          title="We couldn't find that project."
          action={
            <Link href="/projects" className="fz-button fz-button--small">
              Back to projects
            </Link>
          }
        >
          {messageFor(project.error)}
        </EmptyState>
      );
    }
    return <LoadingLine label="Opening the project…" />;
  }

  return <ProjectBody id={id} name={project.data.name} />;
}

function ProjectBody({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const toast = useToast();
  const today = useToday();
  const [status, setStatus] = useState<"open" | "completed" | "all">("open");
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState(name);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const pending = useRef(false);

  async function addTask(event: FormEvent) {
    event.preventDefault();
    const value = title.trim();
    if (!value || pending.current) return;
    pending.current = true;
    setBusy(true);
    setProblem(null);
    try {
      await createTask({ title: value, projectId: id, clientRequestId: requestId });
      setTitle("");
      setRequestId(crypto.randomUUID());
      await refreshTaskViews();
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function rename(event: FormEvent) {
    event.preventDefault();
    if (pending.current) return;
    const value = newName.trim();
    if (!value || value === name) {
      setRenaming(false);
      return;
    }
    pending.current = true;
    setBusy(true);
    try {
      await updateProject(id, { name: value });
      await invalidate("projects", `project:${id}`);
      setRenaming(false);
      toast.show("Renamed.");
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function remove() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      await deleteProject(id);
      await invalidate("projects", "inbox", "tasks", "entries", "today");
      toast.show(`Removed ${name}. Its tasks are still here.`);
      router.push("/projects");
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <ScreenTitle
        title={name}
        detail="Tasks stay in your Inbox if this project is removed."
        actions={
          <Button variant="line" small onClick={() => setRenaming((value) => !value)}>
            {renaming ? "Cancel" : "Rename"}
          </Button>
        }
      />

      {renaming ? (
        <form
          onSubmit={rename}
          className="fz-row"
          style={{ alignItems: "flex-end", marginBottom: "var(--space-5)" }}
        >
          <TextField
            label="Project name"
            value={newName}
            maxLength={80}
            onChange={(event) => setNewName(event.target.value)}
          />
          <Button type="submit" disabled={busy || !newName.trim()}>
            Save name
          </Button>
        </form>
      ) : null}

      <form
        onSubmit={addTask}
        className="fz-row"
        style={{ alignItems: "flex-end", marginBottom: "var(--space-5)" }}
      >
        <TextField
          label={`Add a task to ${name}`}
          value={title}
          maxLength={500}
          onChange={(event) => setTitle(event.target.value)}
          data-testid="project-task-input"
        />
        <Button type="submit" variant="line" disabled={busy || !title.trim()}>
          Add task
        </Button>
      </form>
      {problem ? <Notice role="alert">{problem}</Notice> : null}

      <div className="fz-view-switch" role="group" aria-label="Project task status">
        {(["open", "completed", "all"] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={status === value}
            onClick={() => setStatus(value)}
          >
            {value === "open" ? "Open" : value === "completed" ? "Completed" : "All"}
          </button>
        ))}
      </div>
      <PagedTasks key={`${id}:${status}`} projectId={id} status={status} today={today} />

      <section className="fz-section" aria-label="Remove this project">
        {confirmDelete ? (
          <div className="fz-stack">
            <p>
              Remove the project “{name}”? Its tasks and journal entries stay. They just lose the
              project name.
            </p>
            <div className="fz-row">
              <Button
                disabled={busy}
                onClick={() => void remove()}
                data-testid="project-delete-confirm"
              >
                Yes, remove the project
              </Button>
              <Button variant="quiet" onClick={() => setConfirmDelete(false)}>
                Keep it
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="quiet"
            onClick={() => setConfirmDelete(true)}
            data-testid="project-delete"
          >
            Remove this project
          </Button>
        )}
      </section>
    </>
  );
}
