"use client";

/**
 * The Inbox: open tasks that have no project yet. Capture happens from the top bar (quick add),
 * so this screen only has to show what is waiting and let the person work through it.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { TaskPage, TaskView } from "@/shared/views";
import { api, messageFor } from "@/ui/api/client";
import { listInbox } from "@/ui/api/resources";
import { useQuery } from "@/ui/data/query";
import { useQuickAdd } from "@/ui/shell/quick-add";
import { Button, EmptyState, LoadingLine, Notice, ScreenTitle } from "@/ui/primitives";
import { requestCurrentPage } from "@/ui/tasks/page-request";
import { TaskRow } from "@/ui/tasks/task-row";
import { useToday } from "@/ui/today/today-data";

const PAGE = 50;

/** Pages after the first, tied to the first page they were loaded after. A refresh drops them. */
interface MorePages {
  basedOn: unknown;
  tasks: TaskView[];
  hasMore: boolean;
}

export function InboxScreen() {
  const today = useToday();
  const quickAdd = useQuickAdd();
  const first = useQuery("inbox", () => listInbox(0));
  const [more, setMore] = useState<MorePages | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const firstRef = useRef(first.data);
  useEffect(() => {
    firstRef.current = first.data;
    return () => {
      firstRef.current = undefined;
    };
  }, [first.data]);
  const loadingRef = useRef(false);

  const extraTasks = more && more.basedOn === first.data ? more.tasks : [];
  const tasks = [...(first.data?.tasks ?? []), ...extraTasks];
  const hasMore =
    more && more.basedOn === first.data ? more.hasMore : (first.data?.hasMore ?? false);

  async function loadMore() {
    if (loadingRef.current) return;
    loadingRef.current = true;
    const basedOn = first.data;
    setLoadingMore(true);
    setProblem(null);
    try {
      await requestCurrentPage(
        basedOn,
        () => firstRef.current,
        () => api.get<TaskPage>("/api/inbox", { limit: PAGE, offset: tasks.length }),
        (page) => {
          setMore({ basedOn, tasks: [...extraTasks, ...page.tasks], hasMore: page.hasMore });
        },
        (error) => setProblem(messageFor(error)),
      );
    } finally {
      loadingRef.current = false;
      setLoadingMore(false);
    }
  }

  return (
    <>
      <ScreenTitle
        title="Inbox"
        detail={
          tasks.length === 0 && first.status === "ready"
            ? undefined
            : "Tasks without a project. Open one to add details, or choose today's tasks in Today."
        }
        actions={
          <>
            {/* On a phone this is the way to Projects; wide screens have it in the side menu. */}
            <Link
              href="/projects"
              className="fz-button fz-button--line fz-button--small fz-phone-only"
            >
              Projects
            </Link>
            <Button variant="line" small onClick={() => quickAdd.open()}>
              Capture something
            </Button>
          </>
        }
      />

      <div className="fz-inbox-layout">
        <div className="fz-inbox-current">
          {first.status === "loading" && !first.data ? (
            <LoadingLine label="Opening your Inbox…" />
          ) : null}
          {first.status === "error" ? (
            <Notice role="alert">
              {messageFor(first.error)}{" "}
              <Button variant="line" onClick={() => void first.refresh()}>
                Try again
              </Button>
            </Notice>
          ) : null}

          {first.status === "ready" && tasks.length === 0 ? (
            <EmptyState title="Nothing in your Inbox.">
              New tasks land here unless you give them a project. Capture one whenever it comes to
              mind.
            </EmptyState>
          ) : null}

          {tasks.length > 0 ? (
            <ul className="fz-list" data-testid="inbox-list">
              {tasks.map((task) => (
                <TaskRow key={task.id} task={task} today={today} testId="inbox-task" />
              ))}
            </ul>
          ) : null}

          {hasMore ? (
            <div style={{ marginTop: "var(--space-4)" }}>
              <Button variant="line" onClick={() => void loadMore()} disabled={loadingMore}>
                {loadingMore ? "Loading…" : "Show more"}
              </Button>
            </div>
          ) : null}
          {problem ? <Notice role="alert">{problem}</Notice> : null}
        </div>
        <aside className="fz-inbox-guide" aria-label="Other places for tasks">
          <h2>What next?</h2>
          <p>Captured tasks can stay here until you are ready.</p>
          <Link href="/today" className="fz-link-row">
            Choose tasks for Today
          </Link>
          <Link href="/projects" className="fz-link-row">
            Group tasks in Projects
          </Link>
        </aside>
      </div>
    </>
  );
}
