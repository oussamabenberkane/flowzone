"use client";

/**
 * One task in a list: a leaf (the checkbox), the title, what it is about, and a gentle prompt
 * when a repeating task has been quiet for a while. Completing it lets the leaf drift away,
 * then sends the change; if the change is refused, the leaf comes back and the person is told.
 */
import Link from "next/link";
import { useState } from "react";
import type { TaskView } from "@/shared/views";
import { LeafCheck } from "@/ui/leaf";
import { estimateLabel, whenLabel } from "@/ui/format";
import { IconPlus } from "@/ui/icons";
import { Button } from "@/ui/primitives";
import { useAddToToday } from "@/ui/today/add-to-today";
import { lessMotion } from "./task-actions";
import { useToggleTask } from "./use-toggle-task";

const DRIFT_MS = 420;

export function TaskRow({
  task,
  today,
  projectName,
  testId = "task-row",
}: {
  task: TaskView;
  today: string | null;
  projectName?: string | null;
  testId?: string;
}) {
  const toggleTask = useToggleTask();
  const [drifting, setDrifting] = useState(false);
  const [adding, setAdding] = useState(false);
  const river = useAddToToday();
  const done = task.status === "completed";
  const onToday = river.onToday(task.id);

  const meta = [
    onToday && !done ? "On today's river" : null,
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
      className={`fz-task${done ? " is-done" : ""}${drifting ? " is-drifting" : ""}`}
      data-testid={testId}
    >
      <LeafCheck
        title={task.title}
        status={task.status}
        onToggle={() => void toggle()}
        disabled={task.recurrence?.paused === true}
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
      {onToday === false && !done && !task.recurrence?.paused ? (
        <div className="fz-task-actions">
          <Button
            variant="quiet"
            small
            disabled={adding}
            aria-label={`Today: put ${task.title} on today's river`}
            data-tip="Put it on today's river"
            data-testid={`${testId}-today`}
            onClick={() => {
              setAdding(true);
              void river.add(task.id).finally(() => setAdding(false));
            }}
          >
            <IconPlus aria-hidden="true" width={18} height={18} />
            Today
          </Button>
        </div>
      ) : null}
    </li>
  );
}
