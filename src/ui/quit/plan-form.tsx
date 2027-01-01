"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { QuitPlanView } from "@/shared/quit";
import { doctorFirst } from "@/shared/quit-help";
import { QUIT_TYPE_INFO } from "@/shared/quit-options";
import { TidyButton } from "@/ui/ai/tidy-button";
import { messageFor } from "@/ui/api/client";
import {
  Button,
  EmptyState,
  LoadingLine,
  Notice,
  ScreenTitle,
  SelectField,
  TextAreaField,
  TextField,
} from "@/ui/primitives";
import { useToast } from "@/ui/toast";
import { updatePlan, useQuitOverview, useQuitPlan } from "./quit-api";
import styles from "./quit.module.css";

const CURRENCIES =
  "USD EUR GBP CAD AUD NZD CHF SEK NOK DKK PLN CZK HUF RON TRY DZD MAD TND EGP ZAR NGN KES GHS AED SAR INR PKR BDT LKR SGD MYR IDR PHP THB VND JPY KRW CNY HKD TWD BRL MXN ARS CLP COP PEN ILS UAH".split(
    " ",
  );

const numberOrNull = (value: string) => (value.trim() === "" ? null : Number(value));
const text = (value: number | null) => (value === null ? "" : String(value));

export function EditPlanScreen({ id }: { id: string }) {
  const overview = useQuitOverview();
  const detail = useQuitPlan(id);
  if (detail.status === "error" && !detail.data) {
    return (
      <EmptyState
        title="We couldn't find that plan."
        action={
          <Link href="/quit" className="fz-button fz-button--small">
            Back to Quit
          </Link>
        }
      >
        {messageFor(detail.error)}
      </EmptyState>
    );
  }
  if (!overview.data || !detail.data) return <LoadingLine />;
  return <PlanForm plan={detail.data.plan} sharing={overview.data.settings.aiSharing} />;
}

/** Everything that can be added to a plan after it has started. */
function PlanForm({ plan, sharing }: { plan: QuitPlanView; sharing: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [label, setLabel] = useState(plan.label);
  const [unit, setUnit] = useState(plan.limitUnit ?? QUIT_TYPE_INFO[plan.type].unit);
  const [limit, setLimit] = useState(text(plan.limitAmount));
  const [period, setPeriod] = useState<"day" | "week">(plan.limitPeriod ?? "day");
  const [usual, setUsual] = useState(text(plan.usualAmount));
  const [startDate, setStartDate] = useState(plan.startDate);
  const [reasons, setReasons] = useState(plan.reasons);
  const [spend, setSpend] = useState(
    plan.weeklySpendCents ? String(plan.weeklySpendCents / 100) : "",
  );
  const [currency, setCurrency] = useState(plan.currency ?? "");
  const [hours, setHours] = useState(plan.weeklyMinutes ? String(plan.weeklyMinutes / 60) : "");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const reduce = plan.goal === "reduce";
  const warning = doctorFirst(plan.type);
  const backTo = `/quit/${plan.id}`;

  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (spend.trim() && Number(spend) > 0 && !currency) {
      setProblem("Choose a currency for what you spend.");
      return;
    }
    setBusy(true);
    setProblem(null);
    const weeklySpend = numberOrNull(spend);
    const weeklyHours = numberOrNull(hours);
    const fields = {
      label,
      limitAmount: reduce ? numberOrNull(limit) : null,
      limitUnit: reduce ? unit : null,
      limitPeriod: reduce ? period : null,
      usualAmount: reduce ? numberOrNull(usual) : null,
      reasons,
      startDate,
      weeklySpendCents: weeklySpend === null ? null : Math.round(weeklySpend * 100),
      currency: currency || null,
      weeklyMinutes: weeklyHours === null ? null : Math.round(weeklyHours * 60),
    };
    try {
      await updatePlan(plan.id, fields);
      toast.show("Saved.");
      router.push(backTo);
    } catch (error) {
      setProblem(messageFor(error));
      setBusy(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={save} data-testid="quit-plan-form">
      <Link href={backTo} className={styles.back}>
        Back to your plan
      </Link>
      <ScreenTitle
        title="Edit your plan"
        detail="To switch between quitting and cutting down, start another plan."
      />

      {warning ? (
        <Notice>
          <strong>Before you start.</strong> {warning} <Link href="/quit/help">Urgent help</Link>
        </Notice>
      ) : null}

      <TextField
        label="Name"
        hint="Use any name you like, so it stays private on your screen."
        required
        maxLength={60}
        value={label}
        onChange={(event) => setLabel(event.target.value)}
        data-testid="quit-label"
      />

      {reduce ? (
        <fieldset className={styles.group}>
          <legend>Your limit</legend>
          <div className={styles.limit}>
            <TextField
              label="At most"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              required
              value={limit}
              onChange={(event) => setLimit(event.target.value)}
              data-testid="quit-limit"
            />
            <TextField
              label="Of what"
              required
              maxLength={24}
              value={unit}
              onChange={(event) => setUnit(event.target.value)}
            />
            <SelectField
              label="Every"
              value={period}
              onChange={(event) => setPeriod(event.target.value as "day" | "week")}
            >
              <option value="day">Day</option>
              <option value="week">Week</option>
            </SelectField>
          </div>
          <TextField
            label={`Usual amount a ${period} before (optional)`}
            hint="Used to work out the money and time you get back."
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={usual}
            onChange={(event) => setUsual(event.target.value)}
          />
        </fieldset>
      ) : null}

      <div className="fz-stack">
        <TextAreaField
          label="Why do you want this?"
          hint="Your own words, shown back to you when an urge comes."
          rows={4}
          maxLength={2000}
          value={reasons}
          onChange={(event) => setReasons(event.target.value)}
          data-testid="quit-reasons"
        />
        <div>
          <TidyButton text={reasons} onChange={setReasons} allowed={sharing} />
        </div>
      </div>

      <TextField
        label="Start date"
        type="date"
        required
        value={startDate}
        onChange={(event) => setStartDate(event.target.value)}
      />

      <fieldset className={styles.group}>
        <legend>What it takes from you</legend>
        <div className={styles.limit}>
          <TextField
            label="Money a week"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={spend}
            onChange={(event) => setSpend(event.target.value)}
          />
          <SelectField
            label="Currency"
            value={currency}
            disabled={plan.currencyLocked}
            onChange={(event) => setCurrency(event.target.value)}
          >
            <option value="">Choose</option>
            {CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Hours a week"
            type="number"
            inputMode="decimal"
            min={0}
            max={168}
            step="any"
            value={hours}
            onChange={(event) => setHours(event.target.value)}
          />
        </div>
      </fieldset>

      {problem ? <Notice role="alert">{problem}</Notice> : null}
      <div className="fz-row">
        <Button type="submit" disabled={busy} data-testid="quit-plan-save">
          {busy ? "Saving…" : "Save changes"}
        </Button>
        <Link href={backTo} className="fz-button fz-button--quiet">
          Cancel
        </Link>
      </div>
    </form>
  );
}
