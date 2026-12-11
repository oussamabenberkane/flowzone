import { test } from "node:test";
import assert from "node:assert/strict";
import { SessionClock } from "./session-clock";
import { FocusRecorder } from "./focus-recorder";
import type { FocusPulse, FocusSummaryView } from "@/shared/workspace";
import { quietWorkspaceFixture, expressiveWorkspaceFixture } from "@/shared/workspace-fixtures";
import { downgrade, effectiveQuality, worldLight } from "../world/world-policy";

test("monotonic timer ignores callback count and paused/background time", () => {
  const c = new SessionClock(1_500_000);
  c.tick(999);
  assert.equal(c.elapsed, 0);
  c.resume(1000);
  c.tick(5100);
  assert.equal(c.elapsed, 4100);
  c.pause(6000);
  c.tick(500_000);
  assert.equal(c.elapsed, 5000);
  c.resume(600_000);
  c.tick(610_000);
  assert.equal(c.elapsed, 15_000);
  c.end(611_000);
  c.resume(800_000);
  assert.equal(c.state, "ended");
  c.reset();
  assert.equal(c.state, "off");
  assert.equal(c.elapsed, 0);
});
test("idle boundary cannot be bypassed by a late interaction; resume is explicit", () => {
  const c = new SessionClock(1_500_000);
  c.resume(0);
  c.touch(310_000);
  assert.equal(c.state, "needs-resume");
  assert.equal(c.elapsed, 300_000);
  c.tick(900_000);
  assert.equal(c.elapsed, 300_000);
  c.resume(900_000);
  c.tick(901_000);
  assert.equal(c.elapsed, 301_000);
});
test("completion clamps elapsed and never completes task data", () => {
  const c = new SessionClock(1000);
  c.resume(0);
  c.tick(2000);
  assert.equal(c.elapsed, 1000);
  assert.equal(c.state, "ended");
});
function summary(sequence = 0): FocusSummaryView {
  return {
    version: 1,
    sessionId: "synthetic",
    taskId: "synthetic",
    startedAt: new Date(0).toISOString(),
    endedAt: null,
    state: "active",
    sequence,
    activeElapsedMs: 0,
  };
}
test("recording serializes pulses and retries exact payload/sequence", async () => {
  const calls: FocusPulse[] = [];
  let inflight = 0;
  let retry = true;
  const r = new FocusRecorder(
    "session",
    "task",
    {
      start: async () => summary(),
      pulse: async (_id, pulse) => {
        assert.equal(inflight++, 0);
        calls.push(pulse);
        await Promise.resolve();
        inflight--;
        if (retry) {
          retry = false;
          throw new Error("lost response");
        }
        return summary(pulse.sequence);
      },
    },
    () => assert.fail("recording should recover"),
  );
  void r.send("resume", 0, true);
  void r.send("pulse", 15_000, true);
  await r.send("pause", 16_000, false);
  assert.deepEqual(
    calls.map((c) => c.sequence),
    [1, 1, 2],
  );
  assert.equal(calls[0], calls[1]);
  assert.equal(calls[2].activeElapsedMs, 1000);
  assert.equal(calls[2].visible, false);
});
test("recording drops oversized gaps; resume sends zero, failure stops further recording", async () => {
  const calls: FocusPulse[] = [];
  let errors = 0;
  const r = new FocusRecorder(
    "s",
    "t",
    {
      start: async () => summary(),
      pulse: async (_id, p) => {
        calls.push(p);
        return summary(p.sequence);
      },
    },
    () => errors++,
  );
  await r.send("resume", 0, true);
  await r.send("pulse", 60_000, true);
  await r.send("resume", 65_000, true);
  assert.deepEqual(
    calls.map((c) => c.activeElapsedMs),
    [0, 0],
  );
  const broken = new FocusRecorder(
    "s",
    "t",
    {
      start: async () => {
        throw new Error("offline");
      },
      pulse: async () => assert.fail(),
    },
    () => errors++,
  );
  await broken.send("resume", 0, true);
  await broken.send("pulse", 15_000, true);
  assert.equal(errors, 1);
});
test("safe fixtures and motion/quality/light policy", () => {
  assert.equal(quietWorkspaceFixture.focusCollectionEnabled, false);
  assert.equal(expressiveWorkspaceFixture.focusCollectionEnabled, false);
  assert.equal(effectiveQuality("expressive", true, false), "still");
  assert.equal(effectiveQuality("still", false, true), "still");
  assert.equal(effectiveQuality("expressive", false, true), "low");
  assert.equal(downgrade("balanced", 89), "balanced");
  assert.equal(downgrade("balanced", 90), "low");
  assert.equal(worldLight("auto", "Africa/Lagos", new Date("2026-12-11T06:00:00Z")), "day");
  assert.equal(worldLight("auto", "Africa/Lagos", new Date("2026-12-11T18:00:00Z")), "night");
  assert.equal(worldLight("day", "invalid"), "day");
});
