import assert from "node:assert/strict";
import { test } from "node:test";
import { levelForXp, summarizeProgress, xpForLevel } from "./progress";
import { foundIds, RIVER_FINDS } from "./river-finds";

test("levels begin exactly at their threshold", () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(xpForLevel), [0, 60, 160, 300, 480]);
  assert.equal(levelForXp(0), 1);
  assert.equal(levelForXp(59), 1);
  assert.equal(levelForXp(60), 2);
  assert.equal(levelForXp(299), 3);
  assert.equal(levelForXp(300), 4);
});

test("a gap between active days takes nothing away", () => {
  const days = [
    { date: "2026-12-01", xp: 70 },
    { date: "2026-12-12", xp: 30 },
  ];
  assert.deepEqual(summarizeProgress(days, "2026-12-20"), {
    totalXp: 100,
    todayXp: 0,
    level: 2,
    levelStartXp: 60,
    nextLevelXp: 160,
    activeDayCount: 2,
    earnedToday: false,
  });
});

test("a timezone rollback keeps experience from the later local day", () => {
  const summary = summarizeProgress([{ date: "2026-12-13", xp: 30 }], "2026-12-12");
  assert.equal(summary.totalXp, 30);
  assert.equal(summary.earnedToday, false);
});

test("finds unlock by level or by active days, and ids are unique", () => {
  assert.deepEqual(foundIds({ level: 1, activeDayCount: 0, quitFreeDays: 0 }), []);
  // Everyone who reached the original day milestones keeps them, whatever their level.
  assert.deepEqual(foundIds({ level: 1, activeDayCount: 14, quitFreeDays: 0 }), [
    "river-stones",
    "bank-reeds",
    "lantern-glow",
  ]);
  assert.equal(
    foundIds({ level: 12, activeDayCount: 14, quitFreeDays: 90 }).length,
    RIVER_FINDS.length,
  );
  assert.equal(new Set(RIVER_FINDS.map((find) => find.id)).size, RIVER_FINDS.length);
});
