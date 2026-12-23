"use client";
import { useState } from "react";
import { addDays } from "@/shared/calendar";
import { getWorkspaceInsights } from "@/ui/api/workspace";
import { messageFor } from "@/ui/api/client";
import { useQuery } from "@/ui/data/query";
import { Button, LoadingLine, Notice, TextField } from "@/ui/primitives";
import styles from "./today.module.css";

const STARTED_WITH = {
  task: "Task completion",
  focus: "Active focus",
  quit: "Quitting check-in",
} as const;

export function Insights({ today, chosenCount }: { today: string; chosenCount: number }) {
  const [open, setOpen] = useState(false);
  return (
    <details className={styles.insights} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>Insights (optional)</summary>
      {open ? <InsightsBody today={today} chosenCount={chosenCount} /> : null}
    </details>
  );
}

function InsightsBody({ today, chosenCount }: { today: string; chosenCount: number }) {
  const query = useQuery("workspace-insights:v1", getWorkspaceInsights);
  const [from, setFrom] = useState(() => addDays(today, -29));
  const [to, setTo] = useState(today);
  const valid = Boolean(from && to && from <= to);
  const rows =
    query.data?.activeDays.filter((row) => valid && row.date >= from && row.date <= to) ?? [];
  return (
    <div className="fz-stack">
      <p>{chosenCount} tasks chosen for today. Plan order is your choice; it is not a score.</p>
      <div className="fz-row">
        <TextField
          label="From"
          type="date"
          value={from}
          onChange={(event) => setFrom(event.target.value)}
        />
        <TextField
          label="To"
          type="date"
          value={to}
          onChange={(event) => setTo(event.target.value)}
        />
      </div>
      {!valid ? <Notice role="alert">Choose a start date on or before the end date.</Notice> : null}
      {query.status === "loading" ? <LoadingLine label="Loading optional history…" /> : null}
      {query.status === "error" ? (
        <Notice role="alert">
          {messageFor(query.error)}{" "}
          <Button variant="line" onClick={() => void query.refresh()}>
            Try again
          </Button>
        </Notice>
      ) : null}
      {query.data ? (
        <>
          <p>{query.data.coverage.explanation}</p>
          <p>
            {query.data.coverage.focusCollectionEnabled
              ? "Focus recording is enabled."
              : "Focus recording is off."}{" "}
            {query.data.coverage.focusStartedAt
              ? `Coverage begins ${query.data.coverage.focusStartedAt.slice(0, 10)}.`
              : "No focus collection start is recorded."}{" "}
            Earlier work is not reconstructed.
          </p>
          {valid ? (
            <>
              <p>
                {new Set(rows.map((row) => row.date)).size} recorded active days in this range. Gaps
                are simply days without recorded evidence.
              </p>
              {rows.length ? (
                <table>
                  <caption>Recorded days, what started them and the XP gathered</caption>
                  <thead>
                    <tr>
                      <th scope="col">Date</th>
                      <th scope="col">Started with</th>
                      <th scope="col">XP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={`${row.date}:${row.source}`}>
                        <td>{row.date}</td>
                        <td>{STARTED_WITH[row.source]}</td>
                        <td>{row.xp}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p>No recorded days in this range. Your tasks remain available as usual.</p>
              )}
            </>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
