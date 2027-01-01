"use client";

/*
 * The leaf is FlowZone's task mark. Beside a task, an empty ring is the place to tap when it is
 * done; it holds a dot while the task is under way and a tick afterwards. Shape and state carry
 * the meaning; the colour only reinforces it.
 */
import type { TaskStatus } from "@/shared/views";

export function Leaf() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path className="fz-leaf-body" d="M6 22C6 12.5 13 6.5 26 6c0 11-6 17.5-20 16Z" />
      <path className="fz-leaf-vein" d="M9.5 21 22 10" />
    </svg>
  );
}

/** The ring to tap when a task is done (or to reopen a finished one). */
export function LeafCheck({
  title,
  status,
  onToggle,
  disabled = false,
  testId,
}: {
  title: string;
  status: TaskStatus;
  onToggle: () => void;
  disabled?: boolean;
  testId?: string;
}) {
  const done = status === "completed";
  const active = status === "in_progress";
  const classes = ["fz-leaf", done ? "is-done" : "", active ? "is-active" : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={`${title}. ${done ? "Done. Select to reopen." : "Not done. Select to complete."}`}
      className={classes}
      onClick={onToggle}
      disabled={disabled}
      data-testid={testId}
      data-status={status}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <circle className="fz-leaf-body" cx="16" cy="16" r="11.5" />
        {done ? <path className="fz-leaf-tick" d="m10.5 16.5 4 4 7.5-8.5" /> : null}
        {active ? <circle className="fz-leaf-dot" cx="16" cy="16" r="5" /> : null}
      </svg>
    </button>
  );
}
