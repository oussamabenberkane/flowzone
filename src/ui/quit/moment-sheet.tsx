"use client";

import { useState, type FormEvent } from "react";
import { addDays } from "@/shared/calendar";
import { QUIT_CATCH_UP_DAYS, type QuitPlanView } from "@/shared/quit";
import { TRIGGERS, type Trigger } from "@/shared/quit-options";
import { messageFor } from "@/ui/api/client";
import { dayLabel } from "@/ui/format";
import {
  Button,
  ChoiceGroup,
  Notice,
  SelectField,
  Sheet,
  TextAreaField,
  TextField,
} from "@/ui/primitives";
import { useToast } from "@/ui/toast";
import { addMoment } from "./quit-api";
import { totalLabel } from "./quit-format";
import styles from "./quit.module.css";

export const TRIGGER_OPTIONS = Object.entries(TRIGGERS).map(([value, label]) => ({
  value: value as Trigger,
  label,
}));

interface Props {
  plan: QuitPlanView;
  today: string;
  open: boolean;
  onClose: () => void;
  /** The day it is about. Today when left out. */
  day?: string;
  onSaved?: () => void;
}

/** Writes down a slip, or adds to the tally when cutting down. Everything but the day is optional. */
export function MomentSheet(props: Props) {
  return (
    <Sheet
      open={props.open}
      onClose={props.onClose}
      title={props.plan.goal === "quit" ? "Write down a slip" : "Add to your tally"}
      testId="quit-moment-sheet"
    >
      {/* Mounted with the sheet, so each opening starts empty and with its own request id. */}
      {props.open ? <MomentForm {...props} /> : null}
    </Sheet>
  );
}

function MomentForm({ plan, today, onClose, onSaved, day: startDay = today }: Props) {
  const toast = useToast();
  const [requestId] = useState(() => crypto.randomUUID());
  const [day, setDay] = useState(startDay);
  const [amount, setAmount] = useState("1");
  const [trigger, setTrigger] = useState<Trigger | "">("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const slip = plan.goal === "quit";
  const days = Array.from({ length: QUIT_CATCH_UP_DAYS + 1 }, (_, back) =>
    addDays(today, -back),
  ).filter((date) => date >= plan.startDate);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const used = Number(amount);
    if (!slip && (!Number.isFinite(used) || used <= 0)) {
      setProblem("Add a number above zero.");
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      const { plan: updated } = await addMoment(plan.id, {
        kind: slip ? "slip" : "use",
        day,
        trigger: trigger || undefined,
        note: note.trim() || undefined,
        amount: slip ? undefined : used,
        clientRequestId: requestId,
      });
      toast.show(
        updated.freeDays > 0
          ? `Written down. You keep your ${totalLabel(updated)}.`
          : "Written down. Tomorrow is a new day to add.",
      );
      onClose();
      onSaved?.();
    } catch (error) {
      setProblem(messageFor(error));
      setBusy(false);
    }
  }

  return (
    <form className="fz-sheet-body" onSubmit={save}>
      {slip ? (
        <p>
          Slips are a common part of quitting. Writing it down helps you see what set it off, and
          everything you have counted stays.
        </p>
      ) : null}
      {!slip ? (
        <TextField
          label={`How many ${plan.limitUnit}?`}
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
      ) : null}
      <SelectField label="When" value={day} onChange={(event) => setDay(event.target.value)}>
        {days.map((date) => (
          <option key={date} value={date}>
            {date === addDays(today, -1) ? "Yesterday" : dayLabel(date, today)}
          </option>
        ))}
      </SelectField>
      <div className={styles.chips}>
        <ChoiceGroup<Trigger | "">
          legend="What set it off? (optional)"
          name="slip-trigger"
          value={trigger}
          onChange={setTrigger}
          options={TRIGGER_OPTIONS}
        />
      </div>
      <TextAreaField
        label="Anything to remember? (optional)"
        hint="Only you see this. It is never shared with the assistant."
        rows={3}
        maxLength={1000}
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      {problem ? <Notice role="alert">{problem}</Notice> : null}
      <div className="fz-sheet-foot">
        <Button variant="quiet" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy} data-testid="quit-moment-save">
          {busy ? "Saving…" : "Write it down"}
        </Button>
      </div>
    </form>
  );
}
