import assert from "node:assert/strict";
import { test } from "node:test";
import type { TaskView } from "../../shared/views";
import { emptyWorkspaceInsightsFixture } from "../../shared/workspace-fixtures";
import { createPlanWriter, movePlannedTask, nextPlannedTask, reflectionEligible } from "./planning";

test("next action follows chosen order and excludes complete and paused work", () => {
  const tasks = [
    { id: "a", status: "completed" },
    { id: "b", status: "pending", recurrence: { paused: true } },
    { id: "c", status: "pending" },
    { id: "d", status: "in_progress" },
  ] as TaskView[];
  assert.equal(nextPlannedTask(tasks)?.id, "c");
  assert.equal(nextPlannedTask([]), null);
  assert.equal(nextPlannedTask(tasks.slice(0, 2)), null);
});
test("reorder preserves identities and boundaries without mutating the source", () => {
  const tasks = Array.from({ length: 10 }, (_, index) => ({ id: String(index) }));
  const moved = movePlannedTask(tasks, "5", "up");
  assert.deepEqual(
    moved.map((task) => task.id),
    ["0", "1", "2", "3", "5", "4", "6", "7", "8", "9"],
  );
  assert.deepEqual(movePlannedTask(moved, "5", "down"), tasks);
  assert.deepEqual(movePlannedTask(tasks, "0", "up"), tasks);
  assert.deepEqual(movePlannedTask(tasks, "9", "down"), tasks);
  assert.deepEqual(movePlannedTask(tasks, "missing", "down"), tasks);
});
test("one writer excludes overlapping saves and releases after failure", async () => {
  const write = createPlanWriter();
  let release!: () => void;
  const first = write(
    () =>
      new Promise<void>((resolve) => {
        release = resolve;
      }),
  );
  assert.equal(
    await write(async () => {
      throw new Error("must not run");
    }),
    false,
  );
  release();
  assert.equal(await first, true);
  await assert.rejects(
    write(async () => {
      throw new Error("network");
    }),
  );
  assert.equal(await write(async () => {}), true);
});
test("reflection uses account date and hour across midnight, DST and invalid zones", () => {
  const now = new Date("2026-12-11T18:30:00Z");
  assert.equal(reflectionEligible(now, "Africa/Lagos", "2026-12-11"), true);
  assert.equal(reflectionEligible(now, "America/New_York", "2026-12-11"), false);
  assert.equal(
    reflectionEligible(new Date("2026-12-11T23:30:00Z"), "Africa/Lagos", "2026-12-11"),
    false,
  );
  assert.equal(
    reflectionEligible(new Date("2026-11-01T00:00:00Z"), "America/New_York", "2026-10-31"),
    true,
  );
  assert.equal(reflectionEligible(now, "invalid", "2026-12-11"), false);
});
test("Agent 02 empty insight fixture has no invented history", () => {
  assert.deepEqual(emptyWorkspaceInsightsFixture.activeDays, []);
  assert.deepEqual(emptyWorkspaceInsightsFixture.focus, []);
  assert.equal(emptyWorkspaceInsightsFixture.coverage.historyComplete, false);
});
