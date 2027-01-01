"use client";

/**
 * One task in a list: its picture, its title and what it is about, a way onto today's river, and
 * the ring to tap when it is done. Tapping the title opens the task's card over the list. On a
 * touch screen a swipe right finishes it and a swipe left puts it on today.
 */
import { useState } from "react";
import type { TaskView } from "@/shared/views";
import { Bloom, BLOOM_MS } from "@/ui/art/bloom";
import { TaskPicture } from "@/ui/art/pictures";
import { LeafCheck } from "@/ui/leaf";
import { estimateLabel, whenLabel } from "@/ui/format";
import { IconCheck, IconPlus } from "@/ui/icons";
import { Button } from "@/ui/primitives";
import { useAddToToday } from "@/ui/today/add-to-today";
import { TaskLink } from "./task-card";
import { SWIPE_PX, useSwipe } from "./use-swipe";
import { useToggleTask } from "./use-toggle-task";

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
  const [blooming, setBlooming] = useState(false);
  const [adding, setAdding] = useState(false);
  const river = useAddToToday();
  const done = task.status === "completed";
  const paused = task.recurrence?.paused === true;
  const onToday = river.onToday(task.id);
  const canAdd = onToday === false && !done && !paused && !adding;

  const meta = [
    onToday && !done ? "On today's river" : null,
    task.status === "in_progress" ? "Started" : null,
    whenLabel({ dueDate: task.dueDate, dueTime: task.dueTime, today }),
    projectName ?? null,
    estimateLabel(task.estimateMinutes),
    task.priority === "high" ? "High priority" : null,
    paused ? "Paused" : null,
  ].filter(Boolean);

  async function toggle() {
    await toggleTask(task, async () => {
      setBlooming(true);
      await new Promise((resolve) => window.setTimeout(resolve, BLOOM_MS));
    });
    setBlooming(false);
  }

  function addToday() {
    setAdding(true);
    void river.add(task.id).finally(() => setAdding(false));
  }

  const swipe = useSwipe({
    right: done || paused || blooming ? undefined : () => void toggle(),
    left: canAdd ? addToday : undefined,
  });

  return (
    <li className="fz-swipe" data-testid={testId}>
      {swipe.dx !== 0 ? (
        <span
          className="fz-swipe-hint"
          data-side={swipe.dx > 0 ? "right" : "left"}
          data-ready={Math.abs(swipe.dx) >= SWIPE_PX}
          style={{ width: Math.abs(swipe.dx) }}
          aria-hidden="true"
        >
          {swipe.dx > 0 ? <IconCheck /> : <IconPlus />}
          {swipe.dx > 0 ? "Done" : "Today"}
        </span>
      ) : null}
      <div
        className={`fz-task${done ? " is-done" : ""}${blooming ? " is-blooming" : ""}`}
        style={
          swipe.dx ? { transform: `translateX(${swipe.dx}px)`, transition: "none" } : undefined
        }
        {...swipe.bind}
      >
        <span className="fz-task-picture">
          {blooming ? <Bloom /> : <TaskPicture title={task.title} />}
        </span>
        <div className="fz-task-body">
          <TaskLink id={task.id}>{task.title}</TaskLink>
          {meta.length > 0 ? <span className="fz-task-meta">{meta.join(", ")}</span> : null}
          {task.recurrence?.adjustSuggested ? (
            <span className="fz-task-note">Quiet for a while. Repeat it less often?</span>
          ) : null}
        </div>
        {onToday === false && !done && !paused ? (
          <Button
            variant="quiet"
            small
            className="fz-task-today"
            disabled={adding}
            aria-label={`Today: put ${task.title} on today's river`}
            data-tip="Put it on today's river"
            data-testid={`${testId}-today`}
            onClick={addToday}
          >
            <IconPlus aria-hidden="true" width={16} height={16} />
            Today
          </Button>
        ) : (
          <span />
        )}
        <LeafCheck
          title={task.title}
          status={task.status}
          onToggle={() => void toggle()}
          disabled={paused || blooming}
          testId={`${testId}-check`}
        />
      </div>
    </li>
  );
}
