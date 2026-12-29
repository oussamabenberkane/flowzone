"use client";

/**
 * Today is one screen: the river, with the day's tasks on it and the day's extras on its bank.
 * It never shows the whole task list.
 *
 * Works from the server's Today. When the network is gone it shows the copy saved on this
 * device, read-only, and says so.
 */
import { useState } from "react";
import type { TaskView } from "@/shared/views";
import { messageFor } from "@/ui/api/client";
import { putPlan } from "@/ui/api/resources";
import { WORKSPACE_PREFERENCES_KEY, workspacePreferencesAdapter } from "@/ui/api/workspace";
import { invalidate, useQuery } from "@/ui/data/query";
import { ExtensionSlot } from "@/ui/extensions/slots";
import { localTimeLabel, longDate } from "@/ui/format";
import { useOnline } from "@/ui/offline/connection";
import { Button, LoadingLine, Notice } from "@/ui/primitives";
import { LevelMeter } from "@/ui/progress/level-meter";
import { COURSES, WATERLINE } from "@/ui/river/course";
import river from "@/ui/river/river.module.css";
import { useMedia } from "@/ui/river/use-media";
import { useToggleTask } from "@/ui/tasks/use-toggle-task";
import { useToast } from "@/ui/toast";
import { useLight } from "@/ui/world/use-world-light";
import { Bank } from "./bank";
import { PlanSheet } from "./plan-sheet";
import { movePlannedTask, nextPlannedTask, writePlan } from "./planning";
import { loadToday, TODAY_KEY, type TodayData } from "./today-data";
import { TodayRiver, useMovingWater } from "./today-river";
import styles from "./today-river.module.css";

export function TodayScreen() {
  const query = useQuery<TodayData>(TODAY_KEY, loadToday);
  const environment = useQuery(WORKSPACE_PREFERENCES_KEY, workspacePreferencesAdapter.load).data
    ?.environment;
  const online = useOnline();
  const toast = useToast();
  const toggle = useToggleTask();
  const night = useLight() === "night";
  const moving = useMovingWater();
  const course = COURSES[useMedia("(max-width: 639px)") ? "tall" : "wide"];
  const [planOpen, setPlanOpen] = useState(false);
  const [busy, setBusy] = useState(false);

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
  const { date } = today;
  const tasks = today.plan.tasks;
  const readOnly = savedAt !== null || !online;
  const done = tasks.filter((task) => task.status === "completed").length;

  /** Save before refreshing: failed or stale writes never roll back newer canonical data. */
  async function savePlan(next: TaskView[]) {
    setBusy(true);
    try {
      const applied = await writePlan(async () => {
        await putPlan(date, { taskIds: next.map((task) => task.id) });
        await invalidate(TODAY_KEY);
      });
      if (!applied) toast.show("The plan is saving. Try again in a moment.");
    } catch (error) {
      toast.show(messageFor(error), { tone: "problem" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={`${styles.stage} ${river.palette}`}
      data-night={night}
      data-environment={environment ?? "woodland"}
      data-moving={moving}
      style={{
        ["--scene-fit" as string]: course.width / (course.height + WATERLINE),
        ["--shore" as string]: WATERLINE / course.width,
      }}
    >
      <header className={styles.heading}>
        <div>
          <h1>Today</h1>
          <p>{longDate(date)}</p>
          {tasks.length > 0 ? (
            <p role="status">
              {done === tasks.length ? "All done. Rest here." : `${done} of ${tasks.length} done`}
            </p>
          ) : null}
        </div>
        <LevelMeter className={styles.meter} />
      </header>
      {savedAt ? (
        <Notice role="status">
          Saved at {localTimeLabel(savedAt)}. Changes need a connection.
        </Notice>
      ) : null}
      <TodayRiver
        tasks={tasks}
        night={night}
        environment={environment ?? "woodland"}
        readOnly={readOnly}
        busy={busy}
        onAdd={() => setPlanOpen(true)}
        onToggle={(task) => void toggle(task)}
        onMove={(task, direction) => void savePlan(movePlannedTask(tasks, task.id, direction))}
        onTakeOff={(task) => void savePlan(tasks.filter((item) => item.id !== task.id))}
      >
        {readOnly ? null : (
          <Bank
            today={date}
            timeZone={today.timeZone}
            freshLook={freshLook.items}
            next={nextPlannedTask(tasks)}
            onChoose={tasks.length > 0 ? () => setPlanOpen(true) : undefined}
          />
        )}
      </TodayRiver>
      {readOnly ? null : (
        <PlanSheet
          open={planOpen}
          onClose={() => setPlanOpen(false)}
          today={date}
          plan={today.plan}
        />
      )}
      <ExtensionSlot name="task-assist" fallback={null} />
    </div>
  );
}
