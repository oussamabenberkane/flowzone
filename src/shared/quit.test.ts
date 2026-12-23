import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createQuitPlanSchema,
  dayPartOf,
  findPatterns,
  milestoneReached,
  nextMilestone,
  openDays,
  quitSettingsSchema,
  savedShare,
  updateQuitPlanSchema,
  weekStart,
  withinLimit,
} from "./quit";
import {
  COUNTRY_HELP,
  HELP_CHECKED_ON,
  HELP_DIRECTORY,
  OTHER_COUNTRY,
  dialable,
  doctorFirst,
  helpFor,
} from "./quit-help";

test("a check-in is offered for finished days only, a week back at most", () => {
  assert.deepEqual(openDays("2026-12-20", "2026-12-23", new Set(["2026-12-21"])), [
    "2026-12-20",
    "2026-12-22",
  ]);
  assert.deepEqual(openDays("2026-12-23", "2026-12-23", new Set()), []);
  assert.equal(openDays("2026-01-01", "2026-12-23", new Set()).length, 7);
});

test("limits work by day and by week, and a week starts on Monday", () => {
  assert.equal(weekStart("2026-12-23"), "2026-12-21");
  assert.equal(weekStart("2026-12-21"), "2026-12-21");
  assert.equal(weekStart("2026-12-27"), "2026-12-21");
  const daily = { limitAmount: 5, limitPeriod: "day" } as const;
  assert.equal(withinLimit(daily, 5, 100), true);
  assert.equal(withinLimit(daily, 5.5, 0), false);
  const weekly = { limitAmount: 5, limitPeriod: "week" } as const;
  assert.equal(withinLimit(weekly, 2, 3), true);
  assert.equal(withinLimit(weekly, 3, 3), false);
});

test("what a day gives back is never negative", () => {
  const reduce = { goal: "reduce", usualAmount: 10, limitPeriod: "day" } as const;
  assert.equal(savedShare(reduce, true, 4), 0.6);
  assert.equal(savedShare(reduce, false, 25), 0);
  assert.equal(savedShare({ ...reduce, usualAmount: null }, true, 0), 0);
  const quit = { goal: "quit", usualAmount: null, limitPeriod: null } as const;
  assert.equal(savedShare(quit, true, null), 1);
  assert.equal(savedShare(quit, false, null), 0);
});

test("milestones are reached once and there is always a next one", () => {
  assert.equal(milestoneReached(2, 3), 3);
  assert.equal(milestoneReached(3, 3), null);
  assert.equal(milestoneReached(3, 4), null);
  assert.equal(nextMilestone(0), 1);
  assert.equal(nextMilestone(30), 60);
  assert.equal(nextMilestone(365), 400);
  assert.equal(nextMilestone(400), 500);
});

test("patterns wait for enough moments and leave the tally out", () => {
  const urge = { kind: "urge", trigger: "stress", helped: "breathing", hour: 23 } as const;
  const use = { kind: "use", trigger: null, helped: null, hour: 9 } as const;
  assert.equal(findPatterns([urge, urge, use, use]), null);
  assert.deepEqual(findPatterns([urge, urge, { ...urge, kind: "slip", trigger: "tired" }, use]), {
    total: 3,
    triggers: [
      { key: "stress", count: 2 },
      { key: "tired", count: 1 },
    ],
    dayParts: [{ key: "night", count: 3 }],
    helped: [{ key: "breathing", count: 2 }],
  });
  assert.deepEqual([4, 5, 12, 17, 22].map(dayPartOf), [
    "night",
    "morning",
    "afternoon",
    "evening",
    "night",
  ]);
});

test("requests keep the goal fixed and phone numbers dialable", () => {
  assert.equal(
    createQuitPlanSchema.safeParse({ type: "smoking", goal: "quit", label: "Smoking" }).success,
    true,
  );
  assert.equal(updateQuitPlanSchema.safeParse({ goal: "reduce" }).success, false);
  assert.equal(quitSettingsSchema.safeParse({ contactPhone: "+44 20 7946 0000" }).success, true);
  assert.equal(quitSettingsSchema.safeParse({ contactPhone: "javascript:1" }).success, false);
  assert.equal(dialable("+44 (0)20-79"), "+4402079");
  assert.equal(dialable("1-800-662-4357"), "18006624357");
});

test("every helpline has a number and an official page behind it", () => {
  assert.match(HELP_CHECKED_ON, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(HELP_DIRECTORY.url, /^https:/);
  assert.equal(new Set(COUNTRY_HELP.map((country) => country.code)).size, COUNTRY_HELP.length);
  for (const country of COUNTRY_HELP) {
    assert(country.emergency.length > 0, country.name);
    for (const line of country.lines) {
      assert.match(line.source, /^https:\/\//, line.name);
      assert.match(dialable(line.number), /^\d{3,}$/, line.name);
    }
  }
  assert.equal(helpFor(OTHER_COUNTRY), null);
  assert.equal(helpFor(null), null);
});

test("a doctor is mentioned first where stopping suddenly can be dangerous", () => {
  assert.match(doctorFirst("alcohol") ?? "", /doctor before you stop/);
  assert.match(doctorFirst("custom") ?? "", /benzodiazepine or an opioid/);
  assert.equal(doctorFirst("sugar"), null);
});
