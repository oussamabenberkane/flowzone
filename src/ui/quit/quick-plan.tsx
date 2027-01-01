"use client";

/**
 * Starting a plan in two taps: what it is about, then quitting or cutting down. Everything else
 * (a private name, reasons, money, dates) can be added on the plan later. Cutting down also needs
 * a limit, and "something else" a name, because nothing works without them.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { doctorFirst } from "@/shared/quit-help";
import { QUIT_TYPES, QUIT_TYPE_INFO, type QuitType } from "@/shared/quit-options";
import { messageFor } from "@/ui/api/client";
import { HabitPicture } from "@/ui/art/pictures";
import { IconBack } from "@/ui/icons";
import { Button, Notice, ScreenTitle, SelectField, TextField } from "@/ui/primitives";
import { useToast } from "@/ui/toast";
import { createPlan } from "./quit-api";
import styles from "./quit.module.css";

export function NewPlanScreen({ type }: { type: QuitType | null }) {
  return (
    <div className={styles.screen}>
      <Link href="/quit" className={styles.back}>
        Back to Quit
      </Link>
      <ScreenTitle title="New plan" />
      <QuickPlan firstType={type} />
    </div>
  );
}

export function QuickPlan({ firstType = null }: { firstType?: QuitType | null }) {
  const [type, setType] = useState(firstType);
  if (type) return <Goal key={type} type={type} onBack={() => setType(null)} />;
  return (
    <section aria-labelledby="first-plan-title" className={styles.first}>
      <h2 id="first-plan-title">What would you like to change?</h2>
      <ul className={styles.habits}>
        {QUIT_TYPES.map((item) => (
          <li key={item}>
            <button type="button" onClick={() => setType(item)} data-testid={`quit-type-${item}`}>
              <HabitPicture type={item} />
              {QUIT_TYPE_INFO[item].name}
            </button>
          </li>
        ))}
      </ul>
      <p className="fz-muted">
        Only you see your plans. They are kept away from the assistant unless you choose otherwise.
      </p>
    </section>
  );
}

function Goal({ type, onBack }: { type: QuitType; onBack: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [requestId] = useState(() => crypto.randomUUID());
  const info = QUIT_TYPE_INFO[type];
  const [name, setName] = useState("");
  const [cutting, setCutting] = useState(false);
  const [limit, setLimit] = useState("");
  const [unit, setUnit] = useState(info.unit);
  const [period, setPeriod] = useState<"day" | "week">("day");
  const [hasDays, setHasDays] = useState(false);
  const [carried, setCarried] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const warning = doctorFirst(type);
  const label = type === "custom" ? name.trim() : info.name;

  async function start(goal: "quit" | "reduce") {
    if (busy) return;
    if (!label) return setProblem("Give it a name first. Any name you like.");
    const days = carried.trim() === "" ? 0 : Number(carried);
    if (goal === "quit" && !(Number.isInteger(days) && days >= 0 && days <= 36_500))
      return setProblem("Write your free days as a whole number.");
    setBusy(true);
    setProblem(null);
    try {
      const plan = await createPlan({
        type,
        goal,
        label,
        ...(goal === "reduce"
          ? { limitAmount: Number(limit), limitUnit: unit.trim(), limitPeriod: period }
          : { carriedDays: days }),
        clientRequestId: requestId,
      });
      toast.show("Your plan has started.");
      router.push(`/quit/${plan.id}`);
    } catch (error) {
      setProblem(messageFor(error));
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="goal-title" className={styles.goal} data-testid="quit-goal">
      <Button variant="quiet" small onClick={onBack}>
        <IconBack width={20} height={20} aria-hidden="true" /> Something different
      </Button>
      <span className={styles.goalPicture}>
        <HabitPicture type={type} />
      </span>
      <h2 id="goal-title">{info.name}</h2>
      {warning ? (
        <Notice>
          <strong>Before you start.</strong> {warning} <Link href="/quit/help">Urgent help</Link>
        </Notice>
      ) : null}
      {type === "custom" ? (
        <TextField
          label="What is it?"
          hint="Use any name you like, so it stays private on your screen."
          maxLength={60}
          value={name}
          autoFocus
          onChange={(event) => setName(event.target.value)}
          data-testid="quit-label"
        />
      ) : null}

      {cutting ? (
        <form
          className="fz-stack"
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            void start("reduce");
          }}
        >
          <div className={styles.limit}>
            <TextField
              label="At most"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              required
              autoFocus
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
          <Button type="submit" disabled={busy || limit === ""} data-testid="quit-plan-save">
            {busy ? "Starting…" : "Start cutting down"}
          </Button>
          <Button variant="quiet" onClick={() => setCutting(false)}>
            I want to quit fully instead
          </Button>
        </form>
      ) : (
        <>
          <div className={styles.goals}>
            <Button disabled={busy} onClick={() => void start("quit")} data-testid="quit-fully">
              {busy ? "Starting…" : "Quit fully"}
            </Button>
            <Button
              variant="line"
              disabled={busy}
              onClick={() => setCutting(true)}
              data-testid="quit-reduce"
            >
              Cut down
            </Button>
          </div>
          {hasDays ? (
            <TextField
              label="Free days you already have"
              hint="They count from the start, when you tap “Quit fully”."
              type="number"
              inputMode="numeric"
              min={0}
              max={36500}
              step={1}
              autoFocus
              value={carried}
              onChange={(event) => setCarried(event.target.value)}
              data-testid="quit-carried"
            />
          ) : (
            <Button variant="quiet" small onClick={() => setHasDays(true)}>
              I already have some free days
            </Button>
          )}
        </>
      )}
      {problem ? <Notice role="alert">{problem}</Notice> : null}
      <p className="fz-hint">It starts today. You can add a name, reasons and more later.</p>
    </section>
  );
}
