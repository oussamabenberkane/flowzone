"use client";

/**
 * The bank of the river: a round button for each other thing today holds. Each one is there only
 * when it has something to offer, and opens as a card. The number is what is waiting inside.
 */
import { useState, type ReactNode } from "react";
import type { FreshLookItemView } from "@/shared/views";
import { WORKSPACE_PREFERENCES_KEY, workspacePreferencesAdapter } from "@/ui/api/workspace";
import { useAi } from "@/ui/ai/use-ai";
import { useQuery } from "@/ui/data/query";
import { IconEddy, IconFinds, IconJournal, IconQuit } from "@/ui/icons";
import { FindsSheet } from "@/ui/progress/collection";
import { useProgress } from "@/ui/progress/use-progress";
import { useQuitOverview } from "@/ui/quit/quit-api";
import { QuitTodaySheet } from "@/ui/quit/today-card";
import { CompanionFigure } from "@/ui/world/companion-figure";
import { FreshLookSheet } from "./eddy";
import { ReflectionSheet, useReflectionDue } from "./reflection-card";
import styles from "./today-river.module.css";

type Card = "fresh" | "quit" | "reflection" | "finds";

export function Bank({
  today,
  timeZone,
  freshLook,
}: {
  today: string;
  timeZone: string;
  freshLook: FreshLookItemView[];
}) {
  const [card, setCard] = useState<Card | null>(null);
  const close = () => setCard(null);
  const ai = useAi();
  const companion = useQuery(WORKSPACE_PREFERENCES_KEY, workspacePreferencesAdapter.load).data
    ?.companion;
  const { enabled: finds } = useProgress();
  const quit = useQuitOverview().data;
  const quitting = quit?.settings.showOnToday
    ? quit.plans.filter((plan) => plan.status === "active")
    : [];
  const reflection = useReflectionDue(today, timeZone);
  const asks = ai.features && !companion?.decorativeOnly;

  return (
    <>
      {freshLook.length > 0 ? (
        <Buoy
          name="Fresh look"
          tip="Tasks that could use a fresh look"
          count={freshLook.length}
          testId="eddy"
          onClick={() => setCard("fresh")}
        >
          <IconEddy />
        </Buoy>
      ) : null}
      {quitting.length > 0 ? (
        <Buoy
          name="Quit"
          tip="Your check-in"
          count={quitting.filter((plan) => plan.openDays.length > 0).length}
          testId="quit-today"
          onClick={() => setCard("quit")}
        >
          <IconQuit />
        </Buoy>
      ) : null}
      {reflection.due ? (
        <Buoy
          name="Reflect"
          tip="Write a line about today"
          count={0}
          testId="reflection-card"
          onClick={() => setCard("reflection")}
        >
          <IconJournal />
        </Buoy>
      ) : null}
      {finds ? (
        <Buoy
          name="Finds"
          tip="What you found along the river"
          count={0}
          testId="finds"
          onClick={() => setCard("finds")}
        >
          <IconFinds />
        </Buoy>
      ) : null}
      {companion?.visible && asks ? (
        <Buoy
          name="Ask"
          tip="Ask for help"
          count={0}
          testId="companion"
          onClick={() => window.dispatchEvent(new Event("flowzone:open-assistant"))}
        >
          <CompanionFigure form={companion.form} />
        </Buoy>
      ) : companion?.visible && companion.decorativeOnly ? (
        <span className={styles.figure}>
          <CompanionFigure form={companion.form} />
        </span>
      ) : null}

      <FreshLookSheet
        open={card === "fresh" && freshLook.length > 0}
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
      {reflection.due ? (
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
      <FindsSheet open={card === "finds"} onClose={close} />
    </>
  );
}

function Buoy({
  name,
  tip,
  count,
  testId,
  onClick,
  children,
}: {
  name: string;
  tip: string;
  count: number;
  testId: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={styles.buoy}
      aria-label={count > 0 ? `${tip}, ${count} waiting` : tip}
      data-tip={tip}
      data-testid={testId}
      onClick={onClick}
    >
      {children}
      {count > 0 ? (
        <span className={styles.count} aria-hidden="true">
          {count}
        </span>
      ) : null}
      <span className={styles.caption} aria-hidden="true">
        {name}
      </span>
    </button>
  );
}
