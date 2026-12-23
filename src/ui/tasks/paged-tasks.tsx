"use client";
import { useEffect, useRef, useState } from "react";
import type { TaskPage, TaskView } from "@/shared/views";
import { api, messageFor } from "@/ui/api/client";
import { useQuery } from "@/ui/data/query";
import { Button, EmptyState, LoadingLine, Notice } from "@/ui/primitives";
import { requestCurrentPage } from "./page-request";
import { TaskRow } from "./task-row";

export function PagedTasks({
  projectId,
  status,
  today,
}: {
  projectId: string;
  status: "open" | "completed" | "all";
  today: string | null;
}) {
  const load = (offset: number) =>
    api.get<TaskPage>("/api/tasks", { projectId, status, offset, limit: 50 });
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
      {first.status === "loading" ? <LoadingLine label="Loading project tasks…" /> : null}
      {first.status === "error" ? (
        <Notice role="alert">
          {messageFor(first.error)}{" "}
          <Button variant="line" onClick={() => void first.refresh()}>
            Try again
          </Button>
        </Notice>
      ) : null}
      {first.status === "ready" && !tasks.length ? (
        <EmptyState
          title={status === "completed" ? "No completed tasks here yet." : "No tasks in this view."}
        >
          Use the status controls to see other tasks.
        </EmptyState>
      ) : null}
      <ul className="fz-list" data-testid="project-tasks">
        {tasks.map((task) => (
          <TaskRow key={task.id} task={task} today={today} testId="project-task" />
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
