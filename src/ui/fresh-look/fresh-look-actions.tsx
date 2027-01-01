"use client";

/**
 * The manual options for a task that needs a fresh look: reschedule, break down, snooze, let go.
 * Shared by "Old tasks" on Today and by the task's own card, so the words and the behaviour match.
 * Nothing here is automatic. Each option is a deliberate choice the person makes.
 */
import { useRef, useState } from "react";
import { addDays } from "@/shared/calendar";
import type { TaskView } from "@/shared/views";
import { messageFor } from "@/ui/api/client";
import { breakDownTask, dropTask, rescheduleTask, snoozeTask } from "@/ui/api/resources";
import { IconCalendar, IconDrop, IconEddy, IconSnooze, IconSteps, IconSun } from "@/ui/icons";
import { Button, TextAreaField, TextField, Tile } from "@/ui/primitives";
import { LeafShape } from "@/ui/river/leaf-shape";
import { useToast } from "@/ui/toast";
import { addToToday, RIVER_FULL } from "@/ui/today/add-to-today";
import { refreshTaskViews } from "@/ui/tasks/task-actions";

const MAX_STEPS = 10;

export function FreshLookActions({
  task,
  today,
  onDone,
  offerToday = false,
}: {
  task: TaskView;
  today: string | null;
  /** Called after an action that moves the task out of the place it was shown. */
  onDone?: () => void;
  /** Adds "Today", where nothing else on screen puts it on today's river. */
  offerToday?: boolean;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [customDate, setCustomDate] = useState("");
  const [steps, setSteps] = useState("");
  const [panel, setPanel] = useState<"date" | "steps" | "drop" | null>(null);
  const show = (next: "date" | "steps" | "drop") => setPanel(panel === next ? null : next);
  const isRepeating = task.recurrence !== null;

  /** The action may answer with its own words for what happened. */
  async function run(action: () => Promise<unknown>, message: string) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      const said = await action();
      await refreshTaskViews(task.id);
      toast.show(typeof said === "string" ? said : message);
      onDone?.();
    } catch (error) {
      toast.show(messageFor(error), { tone: "problem" });
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const stepTitles = steps
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <section className="fz-stack" aria-label="What to do with it" data-testid="fresh-look-actions">
      <div className="fz-tiles fz-tiles--small">
        {offerToday ? (
          <Tile
            icon={<LeafShape />}
            label="Today"
            disabled={busy || !today}
            onClick={() =>
              today &&
              run(async () => {
                if (!isRepeating) await rescheduleTask(task.id, { dueDate: today });
                return (await addToToday(task.id)) === "full" ? RIVER_FULL : undefined;
              }, "On today's river.")
            }
          />
        ) : null}
        {isRepeating ? null : (
          <>
            <Tile
              icon={<IconSun />}
              label="Tomorrow"
              disabled={busy || !today}
              onClick={() =>
                today &&
                run(
                  () => rescheduleTask(task.id, { dueDate: addDays(today, 1) }),
                  "Moved to tomorrow.",
                )
              }
            />
            <Tile
              icon={<IconCalendar />}
              label="Next week"
              disabled={busy || !today}
              onClick={() =>
                today &&
                run(
                  () => rescheduleTask(task.id, { dueDate: addDays(today, 7) }),
                  "Moved to next week.",
                )
              }
            />
            <Tile
              icon={<IconCalendar />}
              label="Pick a day"
              aria-expanded={panel === "date"}
              disabled={busy}
              onClick={() => show("date")}
            />
            <Tile
              icon={<IconEddy />}
              label="No date"
              disabled={busy}
              onClick={() =>
                run(() => rescheduleTask(task.id, { dueDate: null }), "No date for now.")
              }
            />
          </>
        )}
        <Tile
          icon={<IconSnooze />}
          label="Hide 3 days"
          disabled={busy}
          onClick={() => run(() => snoozeTask(task.id), "Hidden for three days.")}
        />
        <Tile
          icon={<IconSnooze />}
          label="Hide a week"
          disabled={busy || !today}
          onClick={() =>
            today && run(() => snoozeTask(task.id, addDays(today, 7)), "Hidden for a week.")
          }
        />
        {task.parentTaskId === null ? (
          <Tile
            icon={<IconSteps />}
            label="Into steps"
            aria-expanded={panel === "steps"}
            disabled={busy}
            onClick={() => show("steps")}
          />
        ) : null}
        <Tile
          icon={<IconDrop />}
          label="Let it go"
          aria-expanded={panel === "drop"}
          disabled={busy}
          onClick={() => show("drop")}
        />
      </div>

      {panel === "date" ? (
        <div className="fz-row fz-row--end">
          <TextField
            disabled={busy}
            label="Day"
            type="date"
            value={customDate}
            onChange={(event) => setCustomDate(event.target.value)}
          />
          <Button
            disabled={busy || !customDate}
            onClick={() => run(() => rescheduleTask(task.id, { dueDate: customDate }), "Moved.")}
          >
            Move it
          </Button>
        </div>
      ) : null}
      {panel === "steps" ? (
        <div className="fz-stack">
          <TextAreaField
            disabled={busy}
            label="One step per line"
            hint={`Up to ${MAX_STEPS}. Small enough to start.`}
            value={steps}
            onChange={(event) => setSteps(event.target.value)}
            rows={4}
          />
          <Button
            disabled={busy || stepTitles.length === 0 || stepTitles.length > MAX_STEPS}
            onClick={() =>
              run(async () => {
                await breakDownTask(
                  task.id,
                  stepTitles.map((title) => ({ title })),
                );
                setSteps("");
                setPanel(null);
              }, "Broken into steps.")
            }
          >
            Break it down
          </Button>
        </div>
      ) : null}
      {panel === "drop" ? (
        <div className="fz-row">
          <p>It leaves your lists and stays in your export.</p>
          <Button
            disabled={busy}
            onClick={() =>
              run(async () => {
                await dropTask(task.id);
                setPanel(null);
              }, "Let go. It's off your lists.")
            }
          >
            Yes, let it go
          </Button>
        </div>
      ) : null}
    </section>
  );
}
