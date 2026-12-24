"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { QuitPlanView } from "@/shared/quit";
import { doctorFirst } from "@/shared/quit-help";
import { QUIT_TYPES, QUIT_TYPE_INFO, type QuitType } from "@/shared/quit-options";
import { messageFor } from "@/ui/api/client";
import {
  Button,
  ChoiceGroup,
  EmptyState,
  LoadingLine,
  Notice,
  ScreenTitle,
  SelectField,
  TextAreaField,
  TextField,
} from "@/ui/primitives";
import { useToast } from "@/ui/toast";
import { createPlan, updatePlan, useQuitOverview, useQuitPlan } from "./quit-api";
import styles from "./quit.module.css";

const CURRENCIES =
  "USD EUR GBP CAD AUD NZD CHF SEK NOK DKK PLN CZK HUF RON TRY DZD MAD TND EGP ZAR NGN KES GHS AED SAR INR PKR BDT LKR SGD MYR IDR PHP THB VND JPY KRW CNY HKD TWD BRL MXN ARS CLP COP PEN ILS UAH".split(
    " ",
  );

const TYPE_OPTIONS = QUIT_TYPES.map((value) => ({ value, label: QUIT_TYPE_INFO[value].name }));

const numberOrNull = (value: string) => (value.trim() === "" ? null : Number(value));
const text = (value: number | null) => (value === null ? "" : String(value));

export function NewPlanScreen({ type }: { type: QuitType | null }) {
  const overview = useQuitOverview();
  if (!overview.data) {
    return overview.status === "error" ? (
      <Notice role="alert">{messageFor(overview.error)}</Notice>
    ) : (
      <LoadingLine />
    );
  }
  return <PlanForm plan={null} firstType={type ?? "smoking"} today={overview.data.today} />;
}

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
  const { plan } = detail.data;
  return <PlanForm plan={plan} firstType={plan.type} today={overview.data.today} />;
}

function PlanForm({
  plan,
  firstType,
  today,
}: {
  plan: QuitPlanView | null;
  firstType: QuitType;
  today: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [requestId] = useState(() => crypto.randomUUID());
  const [type, setType] = useState(firstType);
  // Until the person types their own, the name and unit follow the type.
  const [label, setLabel] = useState<string | null>(plan?.label ?? null);
  const [unit, setUnit] = useState<string | null>(plan?.limitUnit ?? null);
  const [goal, setGoal] = useState<"quit" | "reduce">(plan?.goal ?? "quit");
  const [limit, setLimit] = useState(text(plan?.limitAmount ?? null));
  const [period, setPeriod] = useState<"day" | "week">(plan?.limitPeriod ?? "day");
  const [usual, setUsual] = useState(text(plan?.usualAmount ?? null));
  const [startDate, setStartDate] = useState(plan?.startDate ?? today);
  const [carried, setCarried] = useState("");
  const [reasons, setReasons] = useState(plan?.reasons ?? "");
  const [spend, setSpend] = useState(
    plan?.weeklySpendCents ? String(plan.weeklySpendCents / 100) : "",
  );
  const [currency, setCurrency] = useState(plan?.currency ?? "");
  const [hours, setHours] = useState(plan?.weeklyMinutes ? String(plan.weeklyMinutes / 60) : "");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const shownLabel = label ?? (type === "custom" ? "" : QUIT_TYPE_INFO[type].name);
  const shownUnit = unit ?? QUIT_TYPE_INFO[type].unit;
  const warning = doctorFirst(type);
  const backTo = plan ? `/quit/${plan.id}` : "/quit";

  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (spend.trim() && Number(spend) > 0 && !currency) {
      setProblem("Choose a currency for what you spend.");
      return;
    }
    setBusy(true);
    setProblem(null);
    const reduce = goal === "reduce";
    const weeklySpend = numberOrNull(spend);
    const weeklyHours = numberOrNull(hours);
    const fields = {
      label: shownLabel,
      limitAmount: reduce ? numberOrNull(limit) : null,
      limitUnit: reduce ? shownUnit : null,
      limitPeriod: reduce ? period : null,
      usualAmount: reduce ? numberOrNull(usual) : null,
      reasons,
      startDate,
      weeklySpendCents: weeklySpend === null ? null : Math.round(weeklySpend * 100),
      currency: currency || null,
      weeklyMinutes: weeklyHours === null ? null : Math.round(weeklyHours * 60),
    };
    try {
      const saved = plan
        ? await updatePlan(plan.id, fields)
        : await createPlan({
            ...fields,
            type,
            goal,
            carriedDays: reduce ? 0 : (numberOrNull(carried) ?? 0),
            clientRequestId: requestId,
          });
      toast.show(plan ? "Saved." : "Your plan is ready.");
      router.push(`/quit/${saved.id}`);
    } catch (error) {
      setProblem(messageFor(error));
      setBusy(false);
    }
  }

  return (
    <form
      className={styles.form}
      onSubmit={save}
      // A folded field that needs correcting has to be seen.
      onInvalidCapture={(event) => {
        if (event.target instanceof Element) {
          event.target.closest("details")?.setAttribute("open", "");
        }
      }}
      data-testid="quit-plan-form"
    >
      <Link href={backTo} className={styles.back}>
        {plan ? "Back to your plan" : "Back to Quit"}
      </Link>
      <ScreenTitle
        title={plan ? "Edit your plan" : "Start a plan"}
        detail={
          plan ? "To switch between quitting and cutting down, start another plan." : undefined
        }
      />

      {!plan ? (
        <>
          <div className={styles.chips}>
            <ChoiceGroup<QuitType>
              legend="What is it about?"
              name="quit-type"
              value={type}
              onChange={setType}
              options={TYPE_OPTIONS}
              testId="quit-type"
            />
          </div>
          <ChoiceGroup<"quit" | "reduce">
            legend="What is your goal?"
            name="quit-goal"
            value={goal}
            onChange={setGoal}
            options={[
              { value: "quit", label: "Quit fully" },
              { value: "reduce", label: "Cut down" },
            ]}
            testId="quit-goal"
          />
        </>
      ) : null}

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
        value={shownLabel}
        onChange={(event) => setLabel(event.target.value)}
        data-testid="quit-label"
      />

      {goal === "reduce" ? (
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
              value={shownUnit}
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

      <details className="fz-fold" open={plan ? true : undefined}>
        <summary>Add more, if you like</summary>
        <div className="fz-two">
          <TextField
            label="Start date"
            type="date"
            required
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
          />
          {!plan && goal === "quit" ? (
            <TextField
              label="Free days you already have"
              type="number"
              inputMode="numeric"
              min={0}
              max={36500}
              step={1}
              value={carried}
              onChange={(event) => setCarried(event.target.value)}
              data-testid="quit-carried"
            />
          ) : null}
        </div>

        <TextAreaField
          label="Why do you want this?"
          hint="Your own words, shown back to you when an urge comes."
          rows={4}
          maxLength={2000}
          value={reasons}
          onChange={(event) => setReasons(event.target.value)}
          data-testid="quit-reasons"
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
              disabled={plan?.currencyLocked}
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
      </details>

      {problem ? <Notice role="alert">{problem}</Notice> : null}
      <div className="fz-row">
        <Button type="submit" disabled={busy} data-testid="quit-plan-save">
          {busy ? "Saving…" : plan ? "Save changes" : "Start this plan"}
        </Button>
        <Link href={backTo} className="fz-button fz-button--quiet">
          Cancel
        </Link>
      </div>
    </form>
  );
}
