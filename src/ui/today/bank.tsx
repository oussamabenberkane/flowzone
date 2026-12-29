"use client";

/**
 * The bar below the river: every button of Today that is not about one task, in one row and with
 * its name. Starting the next task comes first, then choosing; the others are there only when they
 * have something to offer, and open as a card. The number is what is waiting inside.
 */
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { FreshLookItemView, TaskView } from "@/shared/views";
import { WORKSPACE_PREFERENCES_KEY, workspacePreferencesAdapter } from "@/ui/api/workspace";
import { useAi } from "@/ui/ai/use-ai";
import { useQuery } from "@/ui/data/query";
import { IconEddy, IconFinds, IconFocus, IconJournal, IconPlus, IconQuit } from "@/ui/icons";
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
  next,
  onChoose,
}: {
  today: string;
  timeZone: string;
  freshLook: FreshLookItemView[];
  /** The task to do next, if one is waiting on the river. */
  next: TaskView | null;
  /** Opens the sheet to choose tasks. Left out while the river itself carries that button. */
  onChoose?: () => void;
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
      <div className={styles.dock} role="group" aria-label="More for today">
        {next ? (
          <Link
            href={`/focus/${next.id}`}
            className={styles.dockButton}
            data-main=""
            aria-label={`Start: ${next.title}`}
            data-tip={next.title}
            data-testid="start-next"
          >
            <IconFocus />
            <span aria-hidden="true">Start</span>
          </Link>
        ) : null}
        {onChoose ? (
          <DockButton
            name="Choose"
            tip="Choose for today"
            main={next === null}
            testId="plan-open"
            onClick={onChoose}
          >
            <IconPlus />
          </DockButton>
        ) : null}
        {freshLook.length > 0 ? (
          <DockButton
            name="Fresh look"
            tip="Tasks that could use a fresh look"
            count={freshLook.length}
            testId="eddy"
            onClick={() => setCard("fresh")}
          >
            <IconEddy />
          </DockButton>
        ) : null}
        {quitting.length > 0 ? (
          <DockButton
            name="Quit"
            tip="Your check-in"
            count={quitting.filter((plan) => plan.openDays.length > 0).length}
            testId="quit-today"
            onClick={() => setCard("quit")}
          >
            <IconQuit />
          </DockButton>
        ) : null}
        {reflection.due ? (
          <DockButton
            name="Reflect"
            tip="Write a line about today"
            testId="reflection-card"
            onClick={() => setCard("reflection")}
          >
            <IconJournal />
          </DockButton>
        ) : null}
        {finds ? (
          <DockButton
            name="Finds"
            tip="What you found along the river"
            testId="finds"
            onClick={() => setCard("finds")}
          >
            <IconFinds />
          </DockButton>
        ) : null}
        {companion?.visible && asks ? (
          <DockButton
            name="Ask"
            tip="Ask for help"
            testId="companion"
            onClick={() => window.dispatchEvent(new Event("flowzone:open-assistant"))}
          >
            <CompanionFigure form={companion.form} />
          </DockButton>
        ) : null}
      </div>
      {companion?.visible && companion.decorativeOnly ? (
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

function DockButton({
  name,
  tip,
  count = 0,
  main = false,
  testId,
  onClick,
  children,
}: {
  name: string;
  tip: string;
  count?: number;
  /** The one that stands out. */
  main?: boolean;
  testId: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={styles.dockButton}
      data-main={main ? "" : undefined}
      // Starts with the name on the button, so asking for it by voice works.
      aria-label={`${name}: ${tip}${count > 0 ? `, ${count} waiting` : ""}`}
      data-tip={tip}
      data-testid={testId}
      onClick={onClick}
    >
      {children}
      <span aria-hidden="true">{name}</span>
      {count > 0 ? (
        <span className={styles.count} aria-hidden="true">
          {count}
        </span>
      ) : null}
    </button>
  );
}
