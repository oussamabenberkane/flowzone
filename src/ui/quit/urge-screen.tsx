"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { QuitPlanView } from "@/shared/quit";
import { HELPED, HELPED_KEYS, type Helped } from "@/shared/quit-options";
import { isNetworkError, messageFor } from "@/ui/api/client";
import { Bloom } from "@/ui/art/bloom";
import { HabitPicture, HelpedPicture } from "@/ui/art/pictures";
import { Button, ChoiceGroup, Notice } from "@/ui/primitives";
import { useToast } from "@/ui/toast";
import { CallContact } from "./help-screen";
import { MomentSheet } from "./moment-sheet";
import { addMoment, updateMoment, useQuitOverview } from "./quit-api";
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

const clock = (ms: number) => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

/**
 * Riding out an urge. It starts at once, with nothing to fill in, and it works without a connection
 * or a plan. Only counting it afterwards needs either.
 */
export function UrgeScreen({ planId }: { planId: string | null }) {
  const overview = useQuitOverview();
  const plans = overview.data?.plans.filter((plan) => plan.status === "active") ?? [];
  const [chosen, setChosen] = useState(planId);
  const plan = plans.find((item) => item.id === chosen) ?? plans[0] ?? null;
  const [passed, setPassed] = useState(false);
  const [written, setWritten] = useState<Written | null>(null);
  const [requestId] = useState(() => crypto.randomUUID());
  const [slipping, setSlipping] = useState(false);
  const router = useRouter();
  const settings = overview.data?.settings;

  function write(target: QuitPlanView) {
    setChosen(target.id);
    setWritten({ status: "saving" });
    addMoment(target.id, { kind: "urge", outcome: "passed", clientRequestId: requestId })
      .then(({ moment }) => setWritten({ status: "saved", momentId: moment.id }))
      .catch((error) =>
        setWritten({
          status: "failed",
          message: isNetworkError(error)
            ? "You're offline, so this isn't counted yet. Keep this page open and try again."
            : messageFor(error),
        }),
      );
  }

  if (passed) return <After plan={plan} plans={plans} written={written} onWrite={write} />;
  return (
    <div className={styles.urge}>
      <h1>This will pass</h1>
      <Ride>
        <Button
          onClick={() => {
            setPassed(true);
            // With several plans and no hint which one it is, the next screen asks.
            if (plan && (plans.length === 1 || plan.id === chosen)) write(plan);
          }}
          data-testid="urge-passed"
        >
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

/** What came of writing the urge down. */
type Written =
  | { status: "saving" }
  | { status: "saved"; momentId: string }
  | { status: "failed"; message: string };

/**
 * Nothing to fill in: it is written down the moment it has eased. The one question after it can be
 * answered with a tap or left alone. Only someone with several plans says which one it was.
 */
function After({
  plan,
  plans,
  written,
  onWrite,
}: {
  plan: QuitPlanView | null;
  plans: QuitPlanView[];
  written: Written | null;
  onWrite: (plan: QuitPlanView) => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const heading = useRef<HTMLHeadingElement>(null);
  // This takes the place of a longer screen, so start at its top, for the eyes and for a reader.
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, []);
  const [busy, setBusy] = useState(false);

  async function answer(helped: Helped) {
    if (!plan || written?.status !== "saved" || busy) return;
    setBusy(true);
    try {
      await updateMoment(written.momentId, { helped });
      toast.show("Good to know for next time.");
      router.push(`/quit/${plan.id}`);
    } catch (error) {
      toast.show(messageFor(error), { tone: "problem" });
      setBusy(false);
    }
  }

  return (
    <div className={styles.after} data-testid="urge-after">
      <span className={styles.afterPicture}>
        <Bloom />
      </span>
      <h1 ref={heading} tabIndex={-1}>
        You got through it
      </h1>
      {plans.length === 0 ? (
        <>
          <p className={styles.lead}>With a plan, FlowZone counts these for you.</p>
          <div className="fz-row">
            <Link href="/quit/new" className="fz-button">
              Start a plan
            </Link>
            <Link href="/today" className="fz-button fz-button--quiet">
              Back to Today
            </Link>
          </div>
        </>
      ) : plan && written ? (
        <>
          {written.status === "failed" ? (
            <Notice role="alert">
              {written.message}{" "}
              <Button variant="line" small onClick={() => onWrite(plan)}>
                Try again
              </Button>
            </Notice>
          ) : (
            <p role="status" className="fz-muted" data-testid="urge-written">
              {written.status === "saved" ? "Counted. You showed up for yourself." : "Counting it…"}
            </p>
          )}
          <h2>What helped?</h2>
          <ul className={styles.habits}>
            {HELPED_KEYS.map((helped) => (
              <li key={helped}>
                <button
                  type="button"
                  disabled={busy || written.status !== "saved"}
                  onClick={() => void answer(helped)}
                  data-testid={`helped-${helped}`}
                >
                  <HelpedPicture helped={helped} />
                  {HELPED[helped]}
                </button>
              </li>
            ))}
          </ul>
          <Link href={`/quit/${plan.id}`} className="fz-button fz-button--quiet">
            {written.status === "failed" ? "Leave without saving" : "Back to your plan"}
          </Link>
        </>
      ) : (
        <>
          <h2>Which one was it about?</h2>
          <ul className={styles.habits}>
            {plans.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => onWrite(item)}>
                  <HabitPicture type={item.type} />
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
          <Link href="/quit" className="fz-button fz-button--quiet">
            Don’t count it
          </Link>
        </>
      )}
    </div>
  );
}
