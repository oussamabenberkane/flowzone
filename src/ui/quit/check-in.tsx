"use client";

import { useState, type FormEvent } from "react";
import { addDays } from "@/shared/calendar";
import type { QuitCheckInResult, QuitPlanView } from "@/shared/quit";
import { messageFor } from "@/ui/api/client";
import { dayLabel } from "@/ui/format";
import { Button, Notice, TextField } from "@/ui/primitives";
import { useToast } from "@/ui/toast";
import { MomentSheet } from "./moment-sheet";
import { checkIn, refreshQuit } from "./quit-api";
import { totalLabel } from "./quit-format";
import styles from "./quit.module.css";

const asQuestion = (day: string, today: string) =>
  day === addDays(today, -1) ? "yesterday" : dayLabel(day, today);

/** Asks about the finished days that have no answer yet, oldest first. Nothing when there are none. */
export function CheckIn({ plan, today }: { plan: QuitPlanView; today: string }) {
  const day = plan.openDays[0];
  if (!day) return null;
  // A new day is a new question, so its amount starts fresh.
  return <OpenDay key={day} plan={plan} day={day} today={today} />;
}

function OpenDay({ plan, day, today }: { plan: QuitPlanView; day: string; today: string }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [slipping, setSlipping] = useState(false);
  const [amount, setAmount] = useState("");
  const waiting = plan.openDays.length;

  async function answer(days: string[], used?: number) {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    let last: QuitCheckInResult | null = null;
    let milestone: number | null = null;
    try {
      for (const item of days) {
        last = await checkIn(plan.id, { day: item, amount: used });
        milestone = last.milestone ?? milestone;
      }
      if (last) toast.show(resultLabel(last, milestone));
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      // Some of the days may have been saved even if a later one was not.
      if (last) await refreshQuit();
      setBusy(false);
    }
  }

  function saveAmount(event: FormEvent) {
    event.preventDefault();
    const used = Number(amount);
    if (amount.trim() === "" || !Number.isFinite(used) || used < 0) {
      setProblem("Add a number. Zero is fine.");
      return;
    }
    void answer([day], used);
  }

  const question = `How was ${asQuestion(day, today)}?`;
  return (
    <div className={styles.checkIn} data-testid="quit-check-in">
      <h3>{question}</h3>
      {plan.goal === "quit" ? (
        <div className="fz-row">
          <Button small disabled={busy} onClick={() => void answer([day])} data-testid="quit-free">
            It was free
          </Button>
          <Button small variant="line" disabled={busy} onClick={() => setSlipping(true)}>
            There was a slip
          </Button>
          {waiting > 1 ? (
            <Button
              small
              variant="quiet"
              disabled={busy}
              onClick={() => void answer(plan.openDays)}
            >
              All {waiting} open days were free
            </Button>
          ) : null}
        </div>
      ) : (
        <form className={styles.amountRow} onSubmit={saveAmount}>
          <TextField
            label={`How many ${plan.limitUnit}?`}
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
          <Button type="submit" small disabled={busy}>
            Save
          </Button>
        </form>
      )}
      {plan.goal === "reduce" && waiting > 1 ? (
        <p className="fz-muted">{waiting} days are waiting. Answer the ones you remember.</p>
      ) : null}
      {problem ? <Notice role="alert">{problem}</Notice> : null}
      <MomentSheet
        plan={plan}
        today={today}
        open={slipping}
        day={day}
        onClose={() => setSlipping(false)}
      />
    </div>
  );
}

function resultLabel({ plan, counted }: QuitCheckInResult, milestone: number | null): string {
  if (!counted)
    return plan.freeDays > 0
      ? `Written down. You keep your ${totalLabel(plan)}.`
      : "Written down. Every day is a new one to add.";
  if (milestone) return `${totalLabel(plan)}. You reached a marker on your path.`;
  return `Added. ${totalLabel(plan)} so far.`;
}
