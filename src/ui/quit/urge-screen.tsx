"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { QuitPlanView } from "@/shared/quit";
import { HELPED, type Helped, type Trigger } from "@/shared/quit-options";
import { isNetworkError, messageFor } from "@/ui/api/client";
import { Button, ChoiceGroup, Notice, SelectField } from "@/ui/primitives";
import { useToast } from "@/ui/toast";
import { CallContact } from "./help-screen";
import { MomentSheet, TRIGGER_OPTIONS } from "./moment-sheet";
import { addMoment, useQuitOverview } from "./quit-api";
import { BREATH_IN_MS, BREATH_MS, UrgeWave } from "./urge-wave";
import styles from "./quit.module.css";

const MINUTE = 60_000;
const IDEAS = [
  "Drink a glass of water, slowly.",
  "Walk to another room and back.",
  "Put it out of reach, or leave where it is.",
  "Name five things you can see.",
  "Text someone about anything at all.",
  "Run cool water over your hands.",
  "Put on one song and listen to the end.",
  "Tidy one small thing near you.",
  "Step outside and find the furthest thing you can see.",
  "Stretch your arms up and hold for ten seconds.",
];
const HELPED_OPTIONS = Object.entries(HELPED).map(([value, label]) => ({
  value: value as Helped,
  label,
}));
const STRENGTHS = ["1", "2", "3", "4", "5"].map((value) => ({
  value,
  label: value === "1" ? "1, mild" : value === "5" ? "5, strong" : value,
}));

const clock = (ms: number) => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

/**
 * Riding out an urge. It starts at once, with nothing to fill in, and it works without a connection
 * or a plan. Only writing it down afterwards needs either.
 */
export function UrgeScreen({ planId }: { planId: string | null }) {
  const overview = useQuitOverview();
  const plans = overview.data?.plans.filter((plan) => plan.status === "active") ?? [];
  const [chosen, setChosen] = useState(planId);
  const plan = plans.find((item) => item.id === chosen) ?? plans[0] ?? null;
  const [passed, setPassed] = useState(false);
  const [slipping, setSlipping] = useState(false);
  const router = useRouter();
  const settings = overview.data?.settings;

  if (passed) return <After plan={plan} plans={plans} onPlan={setChosen} />;
  return (
    <div className={styles.urge}>
      <h1>This will pass</h1>
      <Ride>
        <Button onClick={() => setPassed(true)} data-testid="urge-passed">
          It has eased
        </Button>
        {plan ? (
          <Button variant="quiet" onClick={() => setSlipping(true)}>
            {plan.goal === "quit" ? "I slipped" : "I went ahead"}
          </Button>
        ) : null}
      </Ride>

      <div className={styles.urgeHelp}>
        <Idea />
        {plan?.reasons ? (
          <section aria-labelledby="urge-reasons">
            <h2 id="urge-reasons">Why I want this</h2>
            <p className={styles.reasons}>{plan.reasons}</p>
          </section>
        ) : null}
        <section aria-labelledby="urge-people">
          <h2 id="urge-people">You don’t have to do this alone</h2>
          {settings?.contactPhone ? <CallContact settings={settings} /> : null}
          <p>
            <Link href="/quit/help">Urgent help</Link>
          </p>
        </section>
      </div>
      {plan && overview.data ? (
        <MomentSheet
          plan={plan}
          today={overview.data.today}
          open={slipping}
          onClose={() => setSlipping(false)}
          onSaved={() => router.push(`/quit/${plan.id}`)}
        />
      ) : null}
    </div>
  );
}

function Ride({ children }: { children: React.ReactNode }) {
  // The clock starts in the browser, so the first paint matches what the server sent.
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [minutes, setMinutes] = useState<"3" | "5" | "10">("5");
  const [extra, setExtra] = useState(0);
  const totalMs = (Number(minutes) + extra) * MINUTE;

  useEffect(() => {
    const begin = Date.now();
    const tick = () => {
      setStartedAt((current) => current ?? begin);
      setNow(Date.now());
    };
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 500);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, []);

  const elapsed = startedAt === null ? 0 : now - startedAt;
  const done = startedAt !== null && elapsed >= totalMs;
  const breathingIn = elapsed % BREATH_MS < BREATH_IN_MS;

  return (
    <section aria-label="Timer" className={styles.ride}>
      <div className={styles.stage}>
        {startedAt === null ? null : <UrgeWave startedAt={startedAt} totalMs={totalMs} />}
        <p className={styles.breath} aria-hidden="true">
          {done ? "You reached the other side" : breathingIn ? "Breathe in" : "Breathe out"}
        </p>
      </div>
      {/* Spoken once at the start and once at the end, not on every breath. */}
      <p className="fz-visually-hidden" role="status">
        {done
          ? "The timer has finished."
          : `Breathe in for four seconds and out for six. The timer runs for ${Number(minutes) + extra} minutes.`}
      </p>
      <div className={styles.controls}>
        <p className={styles.clock} role="timer" data-testid="urge-clock">
          {clock(totalMs - elapsed)}
        </p>
        {done ? (
          <Button
            variant="line"
            onClick={() => setExtra(Math.ceil(elapsed / MINUTE) + 5 - Number(minutes))}
          >
            Still there? Another 5 minutes
          </Button>
        ) : extra === 0 ? (
          <ChoiceGroup<"3" | "5" | "10">
            legend="Minutes"
            name="urge-minutes"
            value={minutes}
            onChange={setMinutes}
            options={[
              { value: "3", label: "3" },
              { value: "5", label: "5" },
              { value: "10", label: "10" },
            ]}
          />
        ) : null}
        <div className="fz-row">{children}</div>
      </div>
    </section>
  );
}

function Idea() {
  const [index, setIndex] = useState(0);
  return (
    <section aria-labelledby="urge-idea">
      <h2 id="urge-idea">Something to do right now</h2>
      <p className={styles.idea} aria-live="polite">
        {IDEAS[index]}
      </p>
      <Button variant="line" small onClick={() => setIndex((index + 1) % IDEAS.length)}>
        Another idea
      </Button>
    </section>
  );
}

function After({
  plan,
  plans,
  onPlan,
}: {
  plan: QuitPlanView | null;
  plans: QuitPlanView[];
  onPlan: (id: string) => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const [requestId] = useState(() => crypto.randomUUID());
  const heading = useRef<HTMLHeadingElement>(null);
  // This takes the place of a longer screen, so start at its top, for the eyes and for a reader.
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, []);
  const [outcome, setOutcome] = useState<"passed" | "open">("passed");
  const [strength, setStrength] = useState("");
  const [trigger, setTrigger] = useState<Trigger | "">("");
  const [helped, setHelped] = useState<Helped | "">("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!plan || busy) return;
    setBusy(true);
    setProblem(null);
    try {
      await addMoment(plan.id, {
        kind: "urge",
        outcome,
        strength: strength ? Number(strength) : undefined,
        trigger: trigger || undefined,
        helped: helped || undefined,
        clientRequestId: requestId,
      });
      toast.show("Written down. You showed up for yourself.");
      router.push(`/quit/${plan.id}`);
    } catch (error) {
      setProblem(
        isNetworkError(error)
          ? "You're offline, so this isn't saved yet. Keep this page open and try again."
          : messageFor(error),
      );
      setBusy(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={save} data-testid="urge-after">
      <h1 ref={heading} tabIndex={-1}>
        You got through it
      </h1>
      {plan ? (
        <>
          <p className={styles.lead}>
            Want to write it down? Every answer is optional, and they show you what works over time.
          </p>
          {plans.length > 1 ? (
            <SelectField
              label="Which plan was it about?"
              value={plan.id}
              onChange={(event) => onPlan(event.target.value)}
            >
              {plans.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </SelectField>
          ) : null}
          <ChoiceGroup<"passed" | "open">
            legend="How is it now?"
            name="urge-outcome"
            value={outcome}
            onChange={setOutcome}
            options={[
              { value: "passed", label: "It passed" },
              { value: "open", label: "Still there a little" },
            ]}
          />
          <ChoiceGroup<string>
            legend="How strong was it?"
            name="urge-strength"
            value={strength}
            onChange={setStrength}
            options={STRENGTHS}
          />
          <div className={styles.chips}>
            <ChoiceGroup<Trigger | "">
              legend="What set it off?"
              name="urge-trigger"
              value={trigger}
              onChange={setTrigger}
              options={TRIGGER_OPTIONS}
            />
          </div>
          <div className={styles.chips}>
            <ChoiceGroup<Helped | "">
              legend="What helped?"
              name="urge-helped"
              value={helped}
              onChange={setHelped}
              options={HELPED_OPTIONS}
            />
          </div>
          {problem ? <Notice role="alert">{problem}</Notice> : null}
          <div className="fz-row">
            <Button type="submit" disabled={busy} data-testid="urge-save">
              {busy ? "Saving…" : "Write it down"}
            </Button>
            <Link href={`/quit/${plan.id}`} className="fz-button fz-button--quiet">
              Skip
            </Link>
          </div>
        </>
      ) : (
        <>
          <p className={styles.lead}>
            With a plan you can keep track of what sets urges off and what helps.
          </p>
          <div className="fz-row">
            <Link href="/quit/new" className="fz-button">
              Start a plan
            </Link>
            <Link href="/today" className="fz-button fz-button--quiet">
              Back to Today
            </Link>
          </div>
        </>
      )}
    </form>
  );
}
