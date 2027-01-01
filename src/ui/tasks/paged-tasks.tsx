"use client";
import { useEffect, useRef, useState } from "react";
import type { TaskPage, TaskView } from "@/shared/views";
import { api, messageFor } from "@/ui/api/client";
import { Bloom } from "@/ui/art/bloom";
import { Picture } from "@/ui/art/pictures";
import { useQuery } from "@/ui/data/query";
import { IconPlus } from "@/ui/icons";
import { Button, EmptyState, LoadingLine, Notice } from "@/ui/primitives";
import { useQuickAdd } from "@/ui/shell/quick-add";
import { requestCurrentPage } from "./page-request";
import { TaskRow } from "./task-row";

export function PagedTasks({
  projectId,
  status,
  today,
  nameOf,
}: {
  /** One project, NO_PROJECT for tasks without one, or null for every task. */
  projectId: string | null;
  status: "open" | "completed";
  today: string | null;
  /** The project name to show on a row, where the list mixes projects. */
  nameOf: (projectId: string) => string | undefined;
}) {
  const quickAdd = useQuickAdd();
  const load = (offset: number) =>
    api.get<TaskPage>("/api/tasks", {
      projectId: projectId ?? undefined,
      status,
      offset,
      limit: 50,
    });
  const first = useQuery(`tasks:project:${projectId}:${status}`, () => load(0));
  const current = useRef(first.data);
  useEffect(() => {
    current.current = first.data;
    return () => {
      current.current = undefined;
    };
  }, [first.data]);
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [more, setMore] = useState<{
    base: TaskPage | undefined;
    tasks: TaskView[];
    hasMore: boolean;
  } | null>(null);
  const extra = more?.base === first.data ? more : null;
  const tasks = [...(first.data?.tasks ?? []), ...(extra?.tasks ?? [])];
  async function next() {
    if (pending.current) return;
    const base = first.data;
    pending.current = true;
    setBusy(true);
    setProblem(null);
    try {
      await requestCurrentPage(
        base,
        () => current.current,
        () => load(tasks.length),
        (page) => {
          setMore({ base, tasks: [...(extra?.tasks ?? []), ...page.tasks], hasMore: page.hasMore });
        },
        (error) => setProblem(messageFor(error)),
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <div className="fz-stack">
      {first.status === "loading" ? <LoadingLine label="Getting your tasks…" /> : null}
      {first.status === "error" ? (
        <Notice role="alert">
          {messageFor(first.error)}{" "}
          <Button variant="line" onClick={() => void first.refresh()}>
            Try again
          </Button>
        </Notice>
      ) : null}
      {first.status === "ready" && !tasks.length ? (
        status === "completed" ? (
          <EmptyState title="Nothing finished here yet." picture={<Bloom />} />
        ) : (
          <EmptyState
            title="Nothing to do here."
            picture={<Picture kind="leaf" />}
            action={
              <Button onClick={() => quickAdd.open()}>
                <IconPlus aria-hidden="true" width={20} height={20} />
                Add a task
              </Button>
            }
          />
        )
      ) : null}
      <ul className="fz-list" data-testid="task-list">
        {tasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            today={today}
            projectName={task.projectId ? nameOf(task.projectId) : null}
          />
        ))}
      </ul>
      {(extra?.hasMore ?? first.data?.hasMore) ? (
        <Button variant="line" disabled={busy} onClick={() => void next()}>
          {busy ? "Loading…" : "Show more"}
        </Button>
      ) : null}
      {problem ? <Notice role="alert">{problem}</Notice> : null}
    </div>
  );
}
