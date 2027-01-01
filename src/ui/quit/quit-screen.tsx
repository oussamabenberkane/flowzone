"use client";

import Link from "next/link";
import { useState } from "react";
import type { QuitOverviewView, QuitPlanView, UpdateQuitSettingsInput } from "@/shared/quit";
import { messageFor } from "@/ui/api/client";
import { getSettings } from "@/ui/api/resources";
import { HabitPicture } from "@/ui/art/pictures";
import { useQuery } from "@/ui/data/query";
import { Button, LoadingLine, Notice, ScreenTitle, TextField, ToggleField } from "@/ui/primitives";
import { useToast } from "@/ui/toast";
import { CheckIn } from "./check-in";
import { saveQuitSettings, useQuitOverview } from "./quit-api";
import { goalLabel, headline, totalLabel } from "./quit-format";
import { QuickPlan } from "./quick-plan";
import { Stones } from "./stones";
import { UrgeBand } from "./urge-band";
import styles from "./quit.module.css";

export function QuitScreen() {
  const overview = useQuitOverview();
  const view = overview.data;
  if (!view) {
    return (
      <>
        <ScreenTitle title="Quit" />
        {overview.status === "error" ? (
          <>
            <Notice role="alert">
              {messageFor(overview.error)}{" "}
              <Button variant="line" small onClick={() => void overview.refresh()}>
                Try again
              </Button>
            </Notice>
            {/* The way through an urge does not depend on the plans loading. */}
            <UrgeBand />
          </>
        ) : (
          <LoadingLine label="Getting your plans…" />
        )}
      </>
    );
  }
  const active = view.plans.filter((plan) => plan.status === "active");
  const paused = view.plans.filter((plan) => plan.status === "paused");
  return (
    <div className={styles.screen}>
      <ScreenTitle
        title="Quit"
        help="Quit something, or cut it down, one day at a time. What you count here stays counted."
        actions={
          view.plans.length > 0 ? (
            <Link href="/quit/new" className="fz-button fz-button--line fz-button--small">
              New plan
            </Link>
          ) : undefined
        }
      />
      {view.plans.length === 0 ? <QuickPlan /> : <UrgeBand />}

      {active.length > 0 ? (
        <ul className={styles.plans} data-testid="quit-plans">
          {active.map((plan) => (
            <li key={plan.id}>
              <PlanCard plan={plan} today={view.today} />
            </li>
          ))}
        </ul>
      ) : null}

      {paused.length > 0 ? (
        <section className="fz-section" aria-labelledby="paused-title">
          <h2 id="paused-title">Set aside</h2>
          <ul className="fz-list">
            {paused.map((plan) => (
              <li key={plan.id}>
                <Link href={`/quit/${plan.id}`} className="fz-link-row">
                  <strong>{plan.label}</strong>
                  <span className="fz-task-meta">{totalLabel(plan)}, kept</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {view.plans.length > 0 ? <Choices view={view} /> : null}
      <p className={styles.fine}>
        FlowZone is support, not medical treatment. For urgent help, or to add someone you trust,
        open <Link href="/quit/help">Urgent help</Link>.
      </p>
    </div>
  );
}

function PlanCard({ plan, today }: { plan: QuitPlanView; today: string }) {
  return (
    <article className={styles.card}>
      <Link href={`/quit/${plan.id}`} className={styles.cardLink}>
        <span className={styles.cardPicture}>
          <HabitPicture type={plan.type} />
        </span>
        <h2>{plan.label}</h2>
        <span>{goalLabel(plan)}</span>
      </Link>
      <p className={styles.headline}>{headline(plan, today)}</p>
      {plan.startDate <= today ? <Stones days={plan.freeDays} small /> : null}
      <CheckIn plan={plan} today={today} />
    </article>
  );
}

function Choices({ view }: { view: QuitOverviewView }) {
  const toast = useToast();
  const account = useQuery("settings", getSettings);
  const [problem, setProblem] = useState<string | null>(null);
  const { settings } = view;

  async function save(change: UpdateQuitSettingsInput) {
    setProblem(null);
    try {
      await saveQuitSettings(change);
      toast.show("Saved.");
    } catch (error) {
      setProblem(messageFor(error));
    }
  }

  const consent = account.data?.consent;
  const quiet = account.data?.quietHours;
  const inQuietHours =
    quiet !== undefined &&
    quiet.start !== quiet.end &&
    (quiet.start < quiet.end
      ? settings.reminderTime >= quiet.start && settings.reminderTime < quiet.end
      : settings.reminderTime >= quiet.start || settings.reminderTime < quiet.end);

  return (
    <details className={`fz-fold fz-section ${styles.choices}`}>
      <summary>Reminders and privacy</summary>
      <ToggleField
        label="Show on Today"
        hint="Today reminds you when a day is waiting for your check-in."
        checked={settings.showOnToday}
        onChange={(showOnToday) => void save({ showOnToday })}
      />
      <ToggleField
        label="Daily check-in reminder"
        hint="One notification a day, only when yesterday is still open."
        checked={settings.reminderEnabled}
        onChange={(reminderEnabled) => void save({ reminderEnabled })}
        testId="quit-reminder"
      />
      {settings.reminderEnabled ? (
        <div className={styles.nested}>
          <TextField
            label="Time"
            type="time"
            required
            // Saved when the person leaves the field, not on every digit.
            key={settings.reminderTime}
            defaultValue={settings.reminderTime}
            onBlur={(event) => {
              const reminderTime = event.target.value;
              if (reminderTime && reminderTime !== settings.reminderTime)
                void save({ reminderTime });
            }}
          />
          {inQuietHours ? (
            <Notice>
              This is inside your quiet hours, so it waits until they end ({quiet?.end}).
            </Notice>
          ) : null}
          {consent && !consent.nudges.enabled ? (
            <Notice>
              Nudges are off, so nothing is sent yet. Turn them on in{" "}
              <Link href="/settings#ai-choices-title">Settings</Link>.
            </Notice>
          ) : null}
          <ToggleField
            label="Name the plan in the notification"
            note="Off, it only says “Your daily check-in is ready.” On, anyone who sees your screen can read the name."
            checked={settings.reminderDetail}
            onChange={(reminderDetail) => void save({ reminderDetail })}
          />
        </div>
      ) : null}
      <ToggleField
        label="Share my plans with the assistant"
        note={`Off, the assistant is told nothing about them. On, the AI provider gets their names, goals, totals, reasons, common triggers and what helped, plus journal entries written for them if Journal is on in Settings. Your notes about slips and your trusted contact are never sent.${
          consent && !consent.ai_features.enabled ? " AI is off in Settings right now." : ""
        }`}
        checked={settings.aiSharing}
        onChange={(aiSharing) => void save({ aiSharing })}
        testId="quit-ai-sharing"
      />
      {problem ? <Notice role="alert">{problem}</Notice> : null}
    </details>
  );
}
