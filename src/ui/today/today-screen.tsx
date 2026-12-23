"use client";

/**
 * Today: the short list behind the river above it, in the same order and with the same numbers,
 * beside what has been found so far, the quiet eddy and the evening reflection. It never shows
 * the whole task list.
 *
 * Works from the server's Today. When the network is gone it shows the copy saved on this
 * device, read-only, and says so.
 */
import Link from "next/link";
import { useState } from "react";
import { TODAY_PLAN_MAX_ITEMS } from "@/shared/tuning";
import type { DayPlanView, TaskView } from "@/shared/views";
import { messageFor } from "@/ui/api/client";
import { putPlan } from "@/ui/api/resources";
import { invalidate, useQuery } from "@/ui/data/query";
import { localTimeLabel, longDate } from "@/ui/format";
import { useOnline } from "@/ui/offline/connection";
import { ExtensionSlot } from "@/ui/extensions/slots";
import { IconClose, IconDown, IconFocus, IconUp } from "@/ui/icons";
import { Button, EmptyState, IconButton, LoadingLine, Notice, ScreenTitle } from "@/ui/primitives";
import { TaskRow } from "@/ui/tasks/task-row";
import { useToast } from "@/ui/toast";
import { Eddy } from "./eddy";
import { markPlanPromptDone, planPromptDoneFor } from "./device-prefs";
import { PlanSheet } from "./plan-sheet";
import { ReflectionCard } from "./reflection-card";
import { Insights } from "./insights";
import { Collection } from "@/ui/progress/collection";
import { QuitTodayCard } from "@/ui/quit/today-card";
import { movePlannedTask, writePlan } from "./planning";

import { loadToday, TODAY_KEY, type TodayData } from "./today-data";

export function TodayScreen() {
  const query = useQuery<TodayData>(TODAY_KEY, loadToday);
  const online = useOnline();
  const [planOpen, setPlanOpen] = useState(false);
  const [arranging, setArranging] = useState(false);

  if (!query.data) {
    if (query.status === "error") {
      return (
        <div className="fz-stack">
          <Notice role="alert">{messageFor(query.error)}</Notice>
          <div>
            <Button variant="line" onClick={() => void query.refresh()}>
              Try again
            </Button>
          </div>
        </div>
      );
    }
    return <LoadingLine label="Opening the water…" />;
  }

  const { today, freshLook, savedAt } = query.data;
  const date = today.date;
  const readOnly = savedAt !== null || !online;

  return (
    <div className="fz-stream-enter">
      <ScreenTitle title="Today" detail={longDate(date)} />

      {readOnly ? (
        <Notice role="status">
          {savedAt
            ? `This is Today as it was at ${localTimeLabel(savedAt)}. Changes need a connection.`
            : "You're offline. Changes need a connection."}
        </Notice>
      ) : null}

      <div className="fz-today-layout">
        <div className="fz-today-primary">
          {!readOnly ? (
            <PlanPrompt
              date={date}
              confirmed={today.plan.confirmed}
              onShow={() => setPlanOpen(true)}
            />
          ) : null}

          <section className="fz-section" aria-labelledby="plan-title" data-testid="today-plan">
            <div className="fz-row fz-plan-heading">
              <h2 id="plan-title">For today</h2>
              {!readOnly && today.plan.tasks.length > 0 ? (
                <div className="fz-row">
                  {today.plan.tasks.length > 1 ? (
                    <Button
                      variant="quiet"
                      small
                      aria-pressed={arranging}
                      onClick={() => setArranging(!arranging)}
                    >
                      {arranging ? "Finish arranging" : "Arrange"}
                    </Button>
                  ) : null}
                  <Button variant="line" small onClick={() => setPlanOpen(true)}>
                    Change the plan
                  </Button>
                </div>
              ) : null}
            </div>

            {today.plan.tasks.length === 0 ? (
              <EmptyState title="Nothing planned yet.">
                A short list is enough. Choose a few that feel possible.
                {!readOnly ? (
                  <span style={{ display: "block", marginTop: "var(--space-3)" }}>
                    <Button small onClick={() => setPlanOpen(true)}>
                      Choose for today
                    </Button>
                  </span>
                ) : null}
              </EmptyState>
            ) : (
              <ol className="fz-list" aria-label="Today's plan in order">
                {today.plan.tasks.map((task, index) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    today={date}
                    testId="plan-task"
                    streamPosition={index + 1}
                    readOnly={readOnly}
                    actions={
                      readOnly ? null : arranging ? (
                        <PlanControls task={task} index={index} plan={today.plan} today={date} />
                      ) : task.status !== "completed" ? (
                        <FocusLink task={task} />
                      ) : null
                    }
                  />
                ))}
              </ol>
            )}

            {!readOnly && today.plan.tasks.length >= TODAY_PLAN_MAX_ITEMS ? (
              <p
                className="fz-muted"
                style={{ marginTop: "var(--space-2)", fontSize: "var(--text-sm)" }}
              >
                That is the most for one day. Take one off to add another.
              </p>
            ) : null}
          </section>

          {!readOnly ? (
            <>
              <Eddy items={freshLook.items} today={date} />
              <ReflectionCard today={date} timeZone={today.timeZone} />
            </>
          ) : null}
        </div>

        <aside className="fz-today-support" aria-label="More from today">
          {!readOnly ? (
            <>
              <QuitTodayCard />
              <Collection />
              <Insights today={date} chosenCount={today.plan.tasks.length} />
            </>
          ) : (
            <p className="fz-muted">Fresh-look actions and reflection need a connection.</p>
          )}
        </aside>
      </div>

      {!readOnly ? (
        <PlanSheet
          open={planOpen}
          onClose={() => setPlanOpen(false)}
          today={date}
          plan={today.plan}
        />
      ) : null}
      <ExtensionSlot name="task-assist" fallback={null} />
    </div>
  );
}

/** Shown once a day, until a plan is confirmed or the prompt is dismissed. It never blocks. */
function PlanPrompt({
  date,
  confirmed,
  onShow,
}: {
  date: string;
  confirmed: boolean;
  onShow: () => void;
}) {
  const [dismissed, setDismissed] = useState(false);
  // Shown at most once a day on this device, until a plan is confirmed. Never blocks anything.
  if (confirmed || dismissed || planPromptDoneFor(date)) return null;

  return (
    <section
      className="fz-card fz-section"
      aria-labelledby="plan-prompt-title"
      data-testid="plan-prompt"
    >
      <h2 id="plan-prompt-title">Plan your day?</h2>
      <p className="fz-muted" style={{ marginTop: "var(--space-1)" }}>
        Here are a few that could fit. Keep, change or skip them.
      </p>
      <div className="fz-row" style={{ marginTop: "var(--space-3)" }}>
        <Button
          small
          onClick={() => {
            markPlanPromptDone(date);
            setDismissed(true);
            onShow();
          }}
          data-testid="plan-prompt-show"
        >
          Show me
        </Button>
        <Button
          variant="quiet"
          small
          onClick={() => {
            markPlanPromptDone(date);
            setDismissed(true);
          }}
        >
          Not today
        </Button>
      </div>
    </section>
  );
}

function FocusLink({ task }: { task: TaskView }) {
  return (
    <Link
      href={`/focus/${task.id}`}
      className="fz-icon-button"
      aria-label={`Focus on ${task.title}`}
      title="Focus"
    >
      <IconFocus aria-hidden="true" />
    </Link>
  );
}

/** Reorder or take off one planned task. The list refreshes only after the save succeeds. */
function PlanControls({
  task,
  index,
  plan,
  today,
}: {
  task: TaskView;
  index: number;
  plan: DayPlanView;
  today: string;
}) {
  const toast = useToast();
  const count = plan.tasks.length;

  const [busy, setBusy] = useState(false);
  async function savePlan(nextTasks: TaskView[]) {
    setBusy(true);
    try {
      const applied = await writePlan(async () => {
        // Save before refreshing: failed or stale writes never roll back newer canonical data.
        await putPlan(today, { taskIds: nextTasks.map((item) => item.id) });
        await invalidate(TODAY_KEY);
      });
      if (!applied) toast.show("The plan is saving. Try again in a moment.");
    } catch (error) {
      toast.show(messageFor(error), { tone: "problem" });
    } finally {
      setBusy(false);
    }
  }
  function move(delta: number) {
    void savePlan(movePlannedTask(plan.tasks, task.id, delta < 0 ? "up" : "down"));
  }

  return (
    <>
      <IconButton
        label={`Move ${task.title} up`}
        onClick={() => move(-1)}
        disabled={busy || index === 0}
      >
        <IconUp />
      </IconButton>
      <IconButton
        label={`Move ${task.title} down`}
        onClick={() => move(1)}
        disabled={busy || index === count - 1}
      >
        <IconDown />
      </IconButton>
      <IconButton
        disabled={busy}
        label={`Take ${task.title} off today's plan`}
        onClick={() => void savePlan(plan.tasks.filter((item) => item.id !== task.id))}
      >
        <IconClose />
      </IconButton>
    </>
  );
}
