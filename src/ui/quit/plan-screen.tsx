"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  DAY_PARTS,
  type QuitMomentView,
  type QuitPatterns,
  type QuitPlanDetailView,
  type QuitSettingsView,
} from "@/shared/quit";
import { doctorFirst } from "@/shared/quit-help";
import { HELPED, TRIGGERS } from "@/shared/quit-options";
import { useAi } from "@/ui/ai/use-ai";
import { messageFor } from "@/ui/api/client";
import { listEntries } from "@/ui/api/resources";
import { useQuery } from "@/ui/data/query";
import { dayLabel, localTimeLabel } from "@/ui/format";
import { entryHeading } from "@/ui/journal/journal-screens";
import { Button, EmptyState, LoadingLine, Notice, ScreenTitle } from "@/ui/primitives";
import { useToast } from "@/ui/toast";
import { CheckIn } from "./check-in";
import { MomentSheet } from "./moment-sheet";
import {
  addMoment,
  deleteMoment,
  deletePlan,
  updatePlan,
  useQuitOverview,
  useQuitPlan,
} from "./quit-api";
import { amountLabel, goalLabel, headline, plural, regainedLabel } from "./quit-format";
import { Stones } from "./stones";
import { UrgeBand } from "./urge-band";
import styles from "./quit.module.css";

export function PlanScreen({ id }: { id: string }) {
  const detail = useQuitPlan(id);
  const overview = useQuitOverview();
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
  if (!detail.data || !overview.data) return <LoadingLine label="Opening your plan…" />;
  return (
    <Plan detail={detail.data} today={overview.data.today} settings={overview.data.settings} />
  );
}

function Plan({
  detail: { plan, moments, patterns },
  today,
  settings,
}: {
  detail: QuitPlanDetailView;
  today: string;
  settings: QuitSettingsView;
}) {
  const ai = useAi();
  const started = plan.startDate <= today;
  const active = plan.status === "active";
  const regained = regainedLabel(plan);
  const warning = doctorFirst(plan.type);
  return (
    <div className={styles.screen}>
      <Link href="/quit" className={styles.back}>
        Back to Quit
      </Link>
      <ScreenTitle
        title={plan.label}
        detail={active ? goalLabel(plan) : "Set aside. Everything you counted is kept."}
        actions={
          <Link
            href={`/quit/${plan.id}/edit`}
            className="fz-button fz-button--line fz-button--small"
          >
            Edit
          </Link>
        }
      />

      <div className={styles.layout}>
        <div className={styles.main}>
          <section aria-label="Your total" className={styles.total}>
            <p className={styles.headline} data-testid="quit-total">
              {headline(plan, today)}
            </p>
            {started ? <Stones days={plan.freeDays} /> : null}
            {regained || plan.urgesPassed > 0 ? (
              <p>
                {regained ? `About ${regained}.` : ""}
                {plan.urgesPassed > 0 ? ` ${plural(plan.urgesPassed, "urge")} ridden out.` : ""}
              </p>
            ) : null}
          </section>
          {active ? <CheckIn plan={plan} today={today} /> : null}
          {active ? <UrgeBand planId={plan.id} /> : null}
          {active && started ? <Log plan={plan} today={today} /> : null}
          <History moments={moments} today={today} unit={plan.limitUnit} />
        </div>

        <div className={styles.side}>
          <section aria-labelledby="reasons-title">
            <h2 id="reasons-title">Why I want this</h2>
            {plan.reasons ? (
              <p className={styles.reasons}>{plan.reasons}</p>
            ) : (
              <p className="fz-muted">
                Nothing here yet. <Link href={`/quit/${plan.id}/edit`}>Add your reasons</Link>, and
                they show up when an urge comes.
              </p>
            )}
          </section>
          <Patterns patterns={patterns} />
          <Written planId={plan.id} today={today} />
          {ai.features && settings.aiSharing ? (
            <section aria-labelledby="talk-title">
              <h2 id="talk-title">Talk it through</h2>
              <p className="fz-muted">The assistant can see this plan because you shared it.</p>
              <Button
                variant="line"
                small
                onClick={() => window.dispatchEvent(new Event("flowzone:open-assistant"))}
              >
                Ask FlowZone
              </Button>
            </section>
          ) : null}
          <section aria-labelledby="care-title">
            <h2 id="care-title">Take care</h2>
            <p className="fz-muted">
              {warning ? `${warning} ` : ""}FlowZone is support, not medical treatment.
            </p>
            <Link href="/quit/help">Urgent help</Link>
          </section>
        </div>
      </div>
      <Ending planId={plan.id} label={plan.label} active={active} />
    </div>
  );
}

function Log({ plan, today }: { plan: QuitPlanDetailView["plan"]; today: string }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function addOne() {
    setBusy(true);
    setProblem(null);
    try {
      await addMoment(plan.id, { kind: "use", amount: 1, clientRequestId: crypto.randomUUID() });
      toast.show("Added to your tally.");
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="log-title" className="fz-stack">
      <h2 id="log-title">Today</h2>
      {plan.goal === "quit" ? (
        <>
          <p>
            {plan.slipToday
              ? "A slip is written down for today. Everything you counted before is still here."
              : "If you slip, write it down. It never takes anything away."}
          </p>
          <div>
            <Button variant="line" onClick={() => setOpen(true)} data-testid="quit-slip">
              {plan.slipToday ? "Write down another slip" : "Write down a slip"}
            </Button>
          </div>
        </>
      ) : (
        <>
          <p data-testid="quit-tally">
            {plan.limitPeriod === "week"
              ? `${plan.weekAmount} of ${amountLabel(plan.limitAmount ?? 0, plan)} this week.`
              : `${plan.todayAmount} of ${amountLabel(plan.limitAmount ?? 0, plan)} today.`}
          </p>
          <div className="fz-row">
            <Button variant="line" disabled={busy} onClick={() => void addOne()}>
              Add 1
            </Button>
            <Button variant="quiet" onClick={() => setOpen(true)}>
              Add another amount
            </Button>
          </div>
        </>
      )}
      {problem ? <Notice role="alert">{problem}</Notice> : null}
      <MomentSheet plan={plan} today={today} open={open} onClose={() => setOpen(false)} />
    </section>
  );
}

function Patterns({ patterns }: { patterns: QuitPatterns | null }) {
  const trigger = patterns?.triggers[0];
  const dayPart = patterns?.dayParts[0];
  const helped = patterns?.helped[0];
  return (
    <section aria-labelledby="patterns-title" data-testid="quit-patterns">
      <h2 id="patterns-title">What you have noticed</h2>
      {patterns && (trigger || dayPart || helped) ? (
        <dl className={styles.patterns}>
          {trigger ? (
            <div>
              <dt>Most common trigger</dt>
              <dd>
                {TRIGGERS[trigger.key]}, {trigger.count} of {patterns.total}
              </dd>
            </div>
          ) : null}
          {dayPart ? (
            <div>
              <dt>Most common time</dt>
              <dd>
                {DAY_PARTS[dayPart.key]}, {dayPart.count} of {patterns.total}
              </dd>
            </div>
          ) : null}
          {helped ? (
            <div>
              <dt>Helped most often</dt>
              <dd>{HELPED[helped.key]}</dd>
            </div>
          ) : null}
        </dl>
      ) : (
        <p className="fz-muted">
          After a few urges or slips, this shows when they tend to come and what helps.
        </p>
      )}
    </section>
  );
}

function Written({ planId, today }: { planId: string; today: string }) {
  const entries = useQuery(`entries:quit:${planId}`, () =>
    listEntries({ quitPlanId: planId, limit: 5 }),
  );
  const list = entries.data?.entries ?? [];
  return (
    <section aria-labelledby="written-title">
      <h2 id="written-title">In your journal</h2>
      {list.length > 0 ? (
        <ul className="fz-list">
          {list.map((entry) => (
            <li key={entry.id}>
              <Link href={`/journal/${entry.id}`} className="fz-link-row">
                <span style={{ fontWeight: 600 }}>{entryHeading(entry)}</span>
                <span className="fz-task-meta">{dayLabel(entry.entryDate, today)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {entries.status === "error" ? (
        <Notice role="alert">{messageFor(entries.error)}</Notice>
      ) : null}
      <Link
        href={`/journal/new?quit=${planId}`}
        className="fz-button fz-button--line fz-button--small"
      >
        Write about it
      </Link>
    </section>
  );
}

const KIND_LABEL = { urge: "Urge", slip: "Slip", use: "Tally" } as const;

function momentLabel(moment: QuitMomentView, unit: string | null): string {
  if (moment.kind === "use") return `Added ${amountLabel(moment.amount ?? 1, { limitUnit: unit })}`;
  if (moment.kind === "urge")
    return moment.outcome === "open" ? "An urge you faced" : "An urge you rode out";
  return "A slip you wrote down";
}

function History({
  moments,
  today,
  unit,
}: {
  moments: QuitMomentView[];
  today: string;
  unit: string | null;
}) {
  const [problem, setProblem] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  if (moments.length === 0) return null;
  const shown = all ? moments : moments.slice(0, 5);

  async function remove(id: string) {
    setProblem(null);
    try {
      await deleteMoment(id);
    } catch (error) {
      setProblem(messageFor(error));
    }
  }

  return (
    <section aria-labelledby="history-title">
      <h2 id="history-title">What you wrote down</h2>
      {problem ? <Notice role="alert">{problem}</Notice> : null}
      <ul className={styles.history}>
        {shown.map((moment) => {
          const details = [
            dayLabel(moment.day, today) +
              (moment.occurredAt ? ` at ${localTimeLabel(moment.occurredAt)}` : ""),
            moment.trigger ? TRIGGERS[moment.trigger].toLowerCase() : null,
            moment.strength ? `strength ${moment.strength} of 5` : null,
            moment.helped ? `helped: ${HELPED[moment.helped].toLowerCase()}` : null,
          ].filter(Boolean);
          return (
            <li key={moment.id}>
              <div>
                <strong>{momentLabel(moment, unit)}</strong>
                <span>{details.join(", ")}</span>
                {moment.note ? <p>{moment.note}</p> : null}
              </div>
              <Button
                variant="quiet"
                small
                aria-label={`Remove ${KIND_LABEL[moment.kind].toLowerCase()} from ${dayLabel(moment.day, today)}`}
                onClick={() => void remove(moment.id)}
              >
                Remove
              </Button>
            </li>
          );
        })}
      </ul>
      {moments.length > 5 ? (
        <Button variant="quiet" small aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `Show all ${moments.length}`}
        </Button>
      ) : null}
    </section>
  );
}

function Ending({ planId, label, active }: { planId: string; label: string; active: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function run(work: () => Promise<unknown>, message: string) {
    setBusy(true);
    setProblem(null);
    try {
      await work();
      toast.show(message);
      return true;
    } catch (error) {
      setProblem(messageFor(error));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.ending} aria-label="Set aside or delete">
      {confirming ? (
        <>
          <p>
            Delete “{label}” with its days, urges and slips? This cannot be undone. Your river finds
            and journal entries stay.
          </p>
          <div className="fz-row">
            <Button
              disabled={busy}
              data-testid="quit-delete-confirm"
              onClick={async () => {
                if (await run(() => deletePlan(planId), "Deleted.")) router.push("/quit");
              }}
            >
              Yes, delete it
            </Button>
            <Button variant="quiet" onClick={() => setConfirming(false)}>
              Keep it
            </Button>
          </div>
        </>
      ) : (
        <div className="fz-row">
          <Button
            variant="line"
            small
            disabled={busy}
            onClick={() =>
              void run(
                () => updatePlan(planId, { status: active ? "paused" : "active" }),
                active ? "Set aside. Everything you counted is kept." : "Welcome back.",
              )
            }
          >
            {active ? "Set this aside" : "Pick it up again"}
          </Button>
          <Button variant="quiet" small onClick={() => setConfirming(true)}>
            Delete this plan
          </Button>
        </div>
      )}
      {problem ? <Notice role="alert">{problem}</Notice> : null}
    </section>
  );
}
