"use client";

/**
 * "Plan my day", for picking by hand: tap tasks in the order you want to do them, then save. The
 * rules-based suggestions come first, "More tasks" adds the rest of the open ones, and nothing is
 * applied until the one main button. The plan holds up to ten tasks.
 *
 * The extension point `plan-day-proposal` sits here: the AI can pick for the person, who still
 * decides.
 */
import { useState } from "react";
import { TODAY_PLAN_MAX_ITEMS } from "@/shared/tuning";
import type {
  DayPlanView,
  EnergyLevel,
  SuggestionReason,
  TaskPage,
  TaskView,
} from "@/shared/views";
import { api, messageFor } from "@/ui/api/client";
import { TaskPicture } from "@/ui/art/pictures";
import { EnergyPicture } from "@/ui/art/tools";
import { getSuggestions, putPlan } from "@/ui/api/resources";
import { invalidate, useQuery } from "@/ui/data/query";
import { Button, ChoiceGroup, LoadingLine, Notice, Sheet, Tile } from "@/ui/primitives";
import { useToast } from "@/ui/toast";
import { ExtensionSlot } from "@/ui/extensions/slots";
import { PlanAiProposal } from "@/ui/ai/plan-ai";
import { useAi } from "@/ui/ai/use-ai";
import { readEnergy, writeEnergy } from "./device-prefs";
import { writePlan } from "./planning";
import { TODAY_KEY } from "./today-data";

const REASON_TEXT: Record<SuggestionReason, string> = {
  due_today: "Due today",
  due_soon: "Due soon",
  in_progress: "In progress",
  high_priority: "High priority",
  resurfacing: "Quiet for a while",
};
const PAGE = 50;

type EnergyChoice = EnergyLevel | "any";

export function PlanSheet({
  open,
  onClose,
  today,
  plan,
}: {
  open: boolean;
  onClose: () => void;
  today: string;
  plan: DayPlanView;
}) {
  return (
    <Sheet open={open} onClose={onClose} title="Plan my day" testId="plan-sheet">
      <PlanSheetBody today={today} plan={plan} onDone={onClose} />
    </Sheet>
  );
}

function PlanSheetBody({
  today,
  plan,
  onDone,
}: {
  today: string;
  plan: DayPlanView;
  onDone: () => void;
}) {
  const toast = useToast();
  const ai = useAi();
  const [energy, setEnergy] = useState<EnergyChoice>(readEnergy() ?? "any");
  const energyFilter = energy === "any" ? undefined : energy;
  const suggestions = useQuery(`suggestions:${energy}`, () => getSuggestions(energyFilter));

  // Starts from the plan as it is now. The order of the ids is the order on the river.
  const [selected, setSelected] = useState<string[]>(() => plan.tasks.map((task) => task.id));
  const [extra, setExtra] = useState<TaskView[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const suggested = suggestions.data?.suggestions ?? [];
  const options = new Map<string, { task: TaskView; detail?: string }>();
  // What is on the river stays in view, so nothing is lost by opening this.
  for (const task of plan.tasks) options.set(task.id, { task });
  for (const { task, reasons: why } of suggested)
    options.set(task.id, { task, detail: why[0] ? REASON_TEXT[why[0]] : undefined });
  for (const task of extra) if (!options.has(task.id)) options.set(task.id, { task });
  const full = selected.length >= TODAY_PLAN_MAX_ITEMS;

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : current.length >= TODAY_PLAN_MAX_ITEMS
          ? current
          : [...current, id],
    );
  }

  async function loadMore() {
    setBusy(true);
    setProblem(null);
    try {
      const page = await api.get<TaskPage>("/api/tasks", { status: "open", limit: PAGE, offset });
      setExtra((current) => [...current, ...page.tasks]);
      setOffset(offset + PAGE);
      setHasMore(page.hasMore);
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      writeEnergy(energy === "any" ? null : energy);
      const applied = await writePlan(async () => {
        await putPlan(today, { taskIds: selected, confirmed: true });
        await invalidate(TODAY_KEY);
      });
      if (!applied) {
        setProblem("The plan is saving. Try again in a moment.");
        return;
      }
      toast.show(selected.length === 0 ? "Today's plan is empty." : "Today's plan is saved.");
      onDone();
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <ChoiceGroup<EnergyChoice>
        legend="Your energy today"
        hint="Suggests tasks that fit how you feel."
        name="plan-energy"
        testId="plan-energy"
        value={energy}
        options={[
          { value: "low", label: "Low", picture: <EnergyPicture level="low" /> },
          { value: "medium", label: "Medium", picture: <EnergyPicture level="medium" /> },
          { value: "high", label: "High", picture: <EnergyPicture level="high" /> },
          { value: "any", label: "Any" },
        ]}
        onChange={setEnergy}
      />

      {suggestions.status === "error" ? (
        <Notice role="alert">{messageFor(suggestions.error)}</Notice>
      ) : null}
      {suggestions.status === "loading" && !suggestions.data ? (
        <LoadingLine label="Finding a few for today…" />
      ) : options.size === 0 ? (
        <Notice>No open tasks yet. Add one first.</Notice>
      ) : (
        <ul className="fz-tiles" aria-label="Tasks for today" data-testid="plan-options">
          {[...options.values()].map(({ task, detail }) => {
            const place = selected.indexOf(task.id);
            const chosen = place >= 0;
            return (
              <li key={task.id}>
                <Tile
                  icon={
                    chosen ? (
                      <span className="fz-tile-place">{place + 1}</span>
                    ) : (
                      <TaskPicture title={task.title} />
                    )
                  }
                  label={task.title}
                  detail={reasons[task.id] ?? detail}
                  aria-pressed={chosen}
                  disabled={busy || (!chosen && full)}
                  onClick={() => toggle(task.id)}
                  data-testid="plan-option"
                />
              </li>
            );
          })}
        </ul>
      )}

      <div className="fz-row">
        <ExtensionSlot name="plan-day-proposal" fallback={null}>
          {ai.features ? (
            <PlanAiProposal
              energy={energyFilter}
              onUse={(items) => {
                setExtra((current) => [...current, ...items.map((item) => item.task)]);
                setReasons(Object.fromEntries(items.map((item) => [item.task.id, item.reason])));
                setSelected(items.slice(0, TODAY_PLAN_MAX_ITEMS).map((item) => item.task.id));
              }}
            />
          ) : undefined}
        </ExtensionSlot>
        {hasMore ? (
          <Button variant="quiet" small disabled={busy} onClick={() => void loadMore()}>
            More tasks
          </Button>
        ) : null}
      </div>
      {problem ? <Notice role="alert">{problem}</Notice> : null}

      <div className="fz-sheet-foot fz-sheet-foot--stick">
        <p className="fz-hint" role="status">
          {selected.length} of {TODAY_PLAN_MAX_ITEMS}
        </p>
        <Button
          onClick={() => void confirm()}
          disabled={busy || (selected.length === 0 && plan.tasks.length === 0)}
          data-testid="plan-confirm"
        >
          {selected.length === 0 && plan.tasks.length > 0 ? "Clear the plan" : "Save plan"}
        </Button>
      </div>
    </>
  );
}
