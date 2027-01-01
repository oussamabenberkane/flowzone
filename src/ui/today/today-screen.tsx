"use client";

/**
 * Today is one screen: the river, with the day's tasks on it and the day's extras on its bank.
 * It never shows the whole task list.
 *
 * Works from the server's Today. When the network is gone it shows the copy saved on this
 * device, read-only, and says so.
 */
import { useRef, useState } from "react";
import type { TaskView } from "@/shared/views";
import { messageFor } from "@/ui/api/client";
import { WORKSPACE_PREFERENCES_KEY, workspacePreferencesAdapter } from "@/ui/api/workspace";
import { useQuery } from "@/ui/data/query";
import { ExtensionSlot } from "@/ui/extensions/slots";
import { localTimeLabel, longDate } from "@/ui/format";
import { useOnline } from "@/ui/offline/connection";
import { BLOOM_MS } from "@/ui/art/bloom";
import { Button, LoadingLine, Notice } from "@/ui/primitives";
import { LevelMeter } from "@/ui/progress/level-meter";
import { COURSES, WATERLINE } from "@/ui/river/course";
import river from "@/ui/river/river.module.css";
import { useMedia } from "@/ui/river/use-media";
import { useQuickAdd } from "@/ui/shell/quick-add";
import { useToggleTask } from "@/ui/tasks/use-toggle-task";
import { useToast } from "@/ui/toast";
import { useLight } from "@/ui/world/use-world-light";
import { Bank } from "./bank";
import { PlanSheet } from "./plan-sheet";
import { fillRiver, saveOrder, swapTask, type RiverChange } from "./fill-river";
import { nextPlannedTask } from "./planning";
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
  const [bloomingId, setBloomingId] = useState<string | null>(null);
  const swapped = useRef(new Set<string>());
  const quickAdd = useQuickAdd();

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

  /** Saves before refreshing: failed or stale writes never roll back newer canonical data. */
  async function change(work: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await work();
    } catch (error) {
      toast.show(messageFor(error), { tone: "problem" });
    } finally {
      setBusy(false);
    }
  }
  const order = (next: TaskView[], said?: string) =>
    change(async () => {
      const before = tasks.map((task) => task.id);
      const applied = await saveOrder(
        date,
        next.map((task) => task.id),
      );
      if (!applied) toast.show("The plan is saving. Try again in a moment.");
      else if (said) sayWithUndo(said, { date, before });
    });
  function sayWithUndo(message: string, { date, before }: Pick<RiverChange, "date" | "before">) {
    toast.show(message, {
      actionLabel: "Undo",
      onAction: () =>
        void saveOrder(date, before).catch((error) =>
          toast.show(messageFor(error), { tone: "problem" }),
        ),
    });
  }
  const fill = () =>
    change(async () => {
      const filled = await fillRiver();
      if (!filled) return quickAdd.open();
      const count = filled.tasks.length;
      sayWithUndo(count === 1 ? "One task for today." : `${count} tasks for today.`, filled);
    });
  const swap = (task: TaskView) =>
    change(async () => {
      const result = await swapTask(task.id, swapped.current);
      if (result) sayWithUndo(`Swapped for “${result.tasks[0].title}”.`, result);
      else toast.show("There's no other open task to swap in.");
    });
  async function finish(task: TaskView) {
    if (task.status === "completed") return void toggle(task);
    await toggle(task, async () => {
      setBloomingId(task.id);
      await new Promise((resolve) => window.setTimeout(resolve, BLOOM_MS));
    });
    setBloomingId(null);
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
          {tasks.length > 0 && !readOnly ? (
            <button
              type="button"
              className={styles.change}
              onClick={() => setPlanOpen(true)}
              data-testid="plan-open"
            >
              Change plan
            </button>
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
        bloomingId={bloomingId}
        onFill={() => void fill()}
        onPick={() => setPlanOpen(true)}
        onToggle={(task) => void finish(task)}
        onFirst={(task) => void order([task, ...tasks.filter((item) => item.id !== task.id)])}
        onSwap={(task) => void swap(task)}
        onTakeOff={(task) =>
          void order(
            tasks.filter((item) => item.id !== task.id),
            "Off today's river. It's still in Tasks.",
          )
        }
      >
        {readOnly ? null : (
          <Bank
            today={date}
            timeZone={today.timeZone}
            freshLook={freshLook.items}
            tasks={tasks}
            next={nextPlannedTask(tasks)}
            onChoose={() => setPlanOpen(true)}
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
