"use client";

/**
 * One task in a list: a leaf (the checkbox), the title, what it is about, and a gentle prompt
 * when a repeating task has been quiet for a while. Completing it lets the leaf drift away,
 * then sends the change; if the change is refused, the leaf comes back and the person is told.
 */
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { TaskView } from "@/shared/views";
import { LeafCheck } from "@/ui/leaf";
import { estimateLabel, whenLabel } from "@/ui/format";
import { lessMotion } from "./task-actions";
import { useToggleTask } from "./use-toggle-task";

const DRIFT_MS = 420;

export function TaskRow({
  task,
  today,
  projectName,
  actions,
  readOnly = false,
  testId = "task-row",
  streamPosition,
}: {
  task: TaskView;
  today: string | null;
  projectName?: string | null;
  /** Extra controls on the right (for example reorder and remove in the day's plan). */
  actions?: ReactNode;
  /** True when showing a saved copy offline: the leaf can be seen but not changed. */
  readOnly?: boolean;
  testId?: string;
  /** The number of this task's leaf on Today's river. */
  streamPosition?: number;
}) {
  const toggleTask = useToggleTask();
  const [drifting, setDrifting] = useState(false);
  const done = task.status === "completed";

  const meta = [
    done ? "Complete" : task.status === "in_progress" ? "In progress" : null,
    whenLabel({ dueDate: task.dueDate, dueTime: task.dueTime, today }),
    projectName ?? null,
    estimateLabel(task.estimateMinutes),
    task.priority === "high" ? "High priority" : null,
  ].filter(Boolean);

  async function toggle() {
    // The leaf drifts off the list first, then the change is sent. If it is refused, it returns.
    await toggleTask(task, async () => {
      if (lessMotion()) return;
      setDrifting(true);
      await new Promise((resolve) => window.setTimeout(resolve, DRIFT_MS));
    });
    setDrifting(false);
  }

  return (
    <li
      className={`fz-task${done ? " is-done" : ""}${drifting ? " is-drifting" : ""}${streamPosition ? " fz-task--placed" : ""}`}
      data-testid={testId}
    >
      {streamPosition ? (
        <span className="fz-task-place" aria-hidden="true">
          {streamPosition}
        </span>
      ) : null}
      <LeafCheck
        title={task.title}
        status={task.status}
        onToggle={() => void toggle()}
        disabled={readOnly || task.recurrence?.paused === true}
        testId={`${testId}-check`}
      />
      <div className="fz-task-body">
        <Link href={`/tasks/${task.id}`}>{task.title}</Link>
        {meta.length > 0 ? <span className="fz-task-meta">{meta.join(", ")}</span> : null}
        {task.recurrence?.adjustSuggested ? (
          <span className="fz-task-note">
            This one has been quiet for a while. Adjust it or pause it?
          </span>
        ) : null}
        {task.recurrence?.paused ? <span className="fz-task-meta">Paused for now</span> : null}
      </div>
      {actions ? <div className="fz-task-actions">{actions}</div> : null}
    </li>
  );
}
