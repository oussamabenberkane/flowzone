"use client";

/**
 * Below the river: one big button that starts the next task, and at most one hint beside it, the
 * most useful thing right now. Everything else has its own place, so there is nothing to choose
 * between here.
 */
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { FreshLookItemView, TaskView } from "@/shared/views";
import { useAi } from "@/ui/ai/use-ai";
import { WORKSPACE_PREFERENCES_KEY, workspacePreferencesAdapter } from "@/ui/api/workspace";
import { HabitPicture, Picture, Weather } from "@/ui/art/pictures";
import { useQuery } from "@/ui/data/query";
import { IconFocus } from "@/ui/icons";
import { LeafShape } from "@/ui/river/leaf-shape";
import { useQuitOverview } from "@/ui/quit/quit-api";
import { QuitTodaySheet } from "@/ui/quit/today-card";
import { CompanionFigure } from "@/ui/world/companion-figure";
import { OldTasksSheet } from "./eddy";
import { ReflectionSheet, useReflectionDue } from "./reflection-card";
import styles from "./today-river.module.css";

/** With this few tasks left, the hint offers to add more. */
const ROOM_LEFT = 2;

interface Hint {
  text: string;
  picture: ReactNode;
  testId: string;
  onClick: () => void;
}

export function Bank({
  today,
  timeZone,
  freshLook,
  tasks,
  next,
  onChoose,
}: {
  today: string;
  timeZone: string;
  freshLook: FreshLookItemView[];
  tasks: TaskView[];
  /** The task to do next, if one is waiting on the river. */
  next: TaskView | null;
  onChoose: () => void;
}) {
  const [card, setCard] = useState<"old" | "quit" | "reflection" | null>(null);
  const close = () => setCard(null);
  const ai = useAi();
  const companion = useQuery(WORKSPACE_PREFERENCES_KEY, workspacePreferencesAdapter.load).data
    ?.companion;
  const quit = useQuitOverview().data;
  const quitting = quit?.settings.showOnToday
    ? quit.plans.filter((plan) => plan.status === "active")
    : [];
  const unanswered = quitting.find((plan) => plan.openDays.length > 0);
  const reflection = useReflectionDue(today, timeZone);
  const left = tasks.filter((task) => task.status !== "completed").length;

  // The first one that applies. An empty river already says what to do on the water.
  const hints: (Hint | false | undefined)[] = [
    reflection.due && {
      text: "How was today?",
      picture: <Weather mood="sun" />,
      testId: "reflection-card",
      onClick: () => setCard("reflection"),
    },
    unanswered && {
      text: `Check in: ${unanswered.label}`,
      picture: <HabitPicture type={unanswered.type} />,
      testId: "quit-today",
      onClick: () => setCard("quit"),
    },
    freshLook.length > 0 && {
      text: freshLook.length === 1 ? "1 old task to sort" : `${freshLook.length} old tasks to sort`,
      picture: <Picture kind="broom" />,
      testId: "eddy",
      onClick: () => setCard("old"),
    },
    tasks.length > 0 &&
      left <= ROOM_LEFT && {
        text: left === 0 ? "Pick something else" : "Add more for today",
        picture: <LeafShape />,
        testId: "plan-more",
        onClick: onChoose,
      },
    companion?.visible &&
      ai.features &&
      !companion.decorativeOnly && {
        text: "Ask for help",
        picture: <CompanionFigure form={companion.form} />,
        testId: "companion",
        onClick: () => window.dispatchEvent(new Event("flowzone:open-assistant")),
      },
  ];
  const hint = hints.find((item): item is Hint => Boolean(item));

  return (
    <>
      {next ? (
        <Link href={`/focus/${next.id}`} className={styles.start} data-testid="start-next">
          <IconFocus />
          <span>Start: {next.title}</span>
        </Link>
      ) : null}
      {hint ? (
        <button
          type="button"
          className={styles.hint}
          onClick={hint.onClick}
          data-testid={hint.testId}
        >
          <span className={styles.hintPicture}>{hint.picture}</span>
          <span>{hint.text}</span>
        </button>
      ) : null}
      {companion?.visible && companion.decorativeOnly ? (
        <span className={styles.figure}>
          <CompanionFigure form={companion.form} />
        </span>
      ) : null}

      <OldTasksSheet
        open={card === "old" && freshLook.length > 0}
        onClose={close}
        items={freshLook}
        today={today}
      />
      {quit && quitting.length > 0 ? (
        <QuitTodaySheet
          open={card === "quit"}
          onClose={close}
          plans={quitting}
          today={quit.today}
        />
      ) : null}
      {/* Stays while it is open: the first words written make it no longer due. */}
      {reflection.due || card === "reflection" ? (
        <ReflectionSheet
          open={card === "reflection"}
          onClose={close}
          today={today}
          onSkip={() => {
            close();
            reflection.skip();
          }}
        />
      ) : null}
    </>
  );
}
