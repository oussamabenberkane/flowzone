/** Quitting support and the journal, against a disposable localhost fixture. No provider, no push.
 * Run: node --conditions=react-server --import tsx scripts/check-quitting.ts
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { MIGRATIONS, openFixtureDatabase } from "./check-fixture";

async function main() {
  const { sql, addPeople, close } = await openFixtureDatabase();
  for (const migration of MIGRATIONS) await sql.query(migration.text);
  await addPeople();

  const { contextForUser } = await import("../src/server/auth/system-context");
  const { createServiceContext } = await import("../src/services/context");
  const { addDays, todayIn } = await import("../src/shared/calendar");
  const { createQuitPlanSchema } = await import("../src/shared/quit");
  const quit = await import("../src/services/quit");
  const entries = await import("../src/services/entries");
  const { createEntrySchema } = await import("../src/shared/api-schemas");
  const { getWorkspaceInsights } = await import("../src/services/workspace");
  const { buildContextData } = await import("../src/services/ai/context");
  const { search } = await import("../src/services/search");
  const { LIFECYCLE_HANDLERS } = await import("../src/services/lifecycle/registry");
  const { quitLifecycleHandler } = await import("../src/services/quit-lifecycle");
  const { quitCheckInText } = await import("../src/services/nudges/copy");

  const a = await createServiceContext(await contextForUser("fixture-a"));
  const b = await createServiceContext(await contextForUser("fixture-b"));
  type Context = typeof a;
  const zone = "America/New_York";
  /** Midday on 1 December 2026 plus `n` days. */
  const on = (n: number, ctx: Context = a): Context => {
    const now = new Date(Date.UTC(2026, 11, 1 + n, 17));
    return { ...ctx, now, timeZone: zone, today: todayIn(zone, now) };
  };
  const plan = (ctx: Context, input: object) =>
    quit.createQuitPlan(ctx, createQuitPlanSchema.parse(input));

  /* Counting */
  const requestId = randomUUID();
  const smoking = {
    type: "smoking",
    goal: "quit",
    label: "Smoking",
    reasons: "Breathe easier",
    weeklySpendCents: 7000,
    currency: "EUR",
    clientRequestId: requestId,
  };
  const { plan: first, created } = await plan(on(0), smoking);
  assert.equal(created, true);
  const again = await plan(on(0), smoking);
  assert.equal(again.created, false);
  assert.equal(again.plan.id, first.id);
  await assert.rejects(
    quit.checkInQuitDay(on(0), first.id, { day: "2026-12-01" }),
    /details need/i,
  );
  const one = await quit.checkInQuitDay(on(1), first.id, { day: "2026-12-01" });
  assert.deepEqual([one.plan.freeDays, one.milestone, one.plan.savedCents], [1, 1, 1000]);
  const repeats = await Promise.all(
    Array.from({ length: 5 }, () => quit.checkInQuitDay(on(1), first.id, { day: "2026-12-01" })),
  );
  assert(repeats.every((result) => result.plan.freeDays === 1 && result.milestone === null));
  console.log("PASS a finished day counts once, retries and concurrent repeats change nothing");

  /* Slips */
  const slip = await quit.addQuitMoment(on(1), first.id, {
    kind: "slip",
    trigger: "stress",
    note: "Private slip note",
  });
  assert.equal(slip.plan.freeDays, 1);
  assert.equal(slip.plan.savedCents, 1000);
  await assert.rejects(quit.checkInQuitDay(on(2), first.id, { day: "2026-12-02" }), /slip/i);
  const late = await quit.addQuitMoment(on(2), first.id, { kind: "slip", day: "2026-12-01" });
  assert.equal(late.plan.freeDays, 1, "a counted day stays counted");
  await quit.deleteQuitMoment(on(2), slip.moment.id);
  const fixed = await quit.checkInQuitDay(on(2), first.id, { day: "2026-12-02" });
  assert.equal(fixed.plan.freeDays, 2, "a slip written by mistake can be taken out");
  const cheaper = await quit.updateQuitPlan(on(2), first.id, { weeklySpendCents: 0 });
  assert.equal(cheaper.savedCents, 2000, "a total never drops");
  await assert.rejects(quit.updateQuitPlan(on(2), first.id, { currency: "USD" }), /currency/);
  console.log("PASS a slip never lowers the total, and money already counted stays");

  /* Cutting down */
  const { plan: coffee } = await plan(on(0), {
    type: "caffeine",
    goal: "reduce",
    label: "Coffee",
    limitAmount: 2,
    limitUnit: "cups",
    limitPeriod: "day",
  });
  assert.equal(
    (await quit.checkInQuitDay(on(1), coffee.id, { day: "2026-12-01", amount: 2 })).counted,
    true,
  );
  const over = await quit.checkInQuitDay(on(2), coffee.id, { day: "2026-12-02", amount: 3 });
  assert.deepEqual([over.counted, over.plan.freeDays], [false, 1]);
  const corrected = await quit.checkInQuitDay(on(2), coffee.id, { day: "2026-12-02", amount: 1 });
  assert.deepEqual([corrected.counted, corrected.plan.freeDays], [true, 2]);
  const tally = await quit.addQuitMoment(on(3), coffee.id, { kind: "use" });
  assert.equal(tally.plan.todayAmount, 1);
  await assert.rejects(quit.addQuitMoment(on(3), coffee.id, { kind: "slip" }), /details need/i);
  await assert.rejects(
    plan(on(0), { type: "caffeine", goal: "reduce", label: "No limit" }),
    /details need/i,
  );
  console.log("PASS limits decide which days count, and a corrected answer can add its day");

  /* XP and finds */
  const xpBefore = (await getWorkspaceInsights(on(5))).progress.totalXp;
  for (let index = 0; index < 6; index += 1)
    await quit.addQuitMoment(on(5), first.id, { kind: index % 2 ? "slip" : "urge" });
  const xpAfter = (await getWorkspaceInsights(on(5))).progress;
  // Ten for starting the day, as with anything else, then five for each of three steps.
  assert.equal(xpAfter.totalXp - xpBefore, 25);
  const { plan: carried } = await plan(on(5), {
    type: "sugar",
    goal: "quit",
    label: "Sugar",
    carriedDays: 30,
  });
  assert.equal((await getWorkspaceInsights(on(5))).quitFreeDays, 30);
  await quit.deleteQuitPlan(on(5), carried.id);
  assert.equal((await getWorkspaceInsights(on(5))).quitFreeDays, 30);
  assert.equal((await getWorkspaceInsights(on(5))).progress.totalXp, xpAfter.totalXp);
  console.log("PASS a slip earns what an urge earns, three a day, and finds outlive a plan");

  /* What helped, said after the urge was already counted */
  const eased = await quit.addQuitMoment(on(5), first.id, { kind: "urge", outcome: "passed" });
  const answered = await quit.updateQuitMoment(on(5), eased.moment.id, { helped: "water" });
  assert.deepEqual([answered.helped, answered.outcome], ["water", "passed"]);
  assert.equal((await getWorkspaceInsights(on(5))).progress.totalXp, xpAfter.totalXp);
  console.log("PASS what helped can be added later, and earns nothing twice");

  /* The weather of an entry */
  const sunny = (await entries.createEntry(on(5), createEntrySchema.parse({ mood: "sun" }))).entry;
  assert.deepEqual([sunny.mood, sunny.body], ["sun", ""]);
  const cleared = await entries.updateEntry(on(5), sunny.id, { mood: null, body: "Only words" });
  assert.equal(cleared.mood, null);
  assert(!createEntrySchema.safeParse({ mood: "fog" }).success);
  await entries.deleteEntry(on(5), sunny.id);
  console.log("PASS an entry can be only its weather, and the weather can be taken off");

  /* Journal */
  const legacy = createEntrySchema.parse({ kind: "note", body: "Queued by an old version" });
  await entries.createEntry(on(5), legacy);
  const { entry: about } = await entries.createEntry(
    on(5),
    createEntrySchema.parse({ body: "Heron thoughts about stopping", quitPlanId: first.id }),
  );
  await entries.createEntry(
    on(5),
    createEntrySchema.parse({ body: "Heron seen on the river walk" }),
  );
  const kinds = await sql.query("SELECT DISTINCT kind, was_note FROM entries");
  assert.deepEqual(kinds.rows, [{ kind: "journal", was_note: false }]);
  await assert.rejects(
    entries.createEntry(
      on(5, b),
      createEntrySchema.parse({ body: "Not mine", quitPlanId: first.id }),
    ),
  );
  console.log("PASS everything written is a journal entry, and old queued notes still save");

  /* The assistant */
  const access = { features: true, notesJournal: true, profile: true };
  const unshared = JSON.stringify(await buildContextData(on(5), access, "heron"));
  assert(!unshared.includes("Smoking") && !unshared.includes("stopping"));
  assert(unshared.includes("river walk"));
  assert.equal((await search(on(5), "heron", 10)).entries.length, 2, "own search finds both");
  await quit.updateQuitSettings(on(5), {
    aiSharing: true,
    contactName: "Private Person",
    contactPhone: "+44 20 7946 0000",
    country: "GB",
  });
  const shared = JSON.stringify(await buildContextData(on(5), access, "heron"));
  assert(shared.includes("Smoking") && shared.includes("Breathe easier"));
  assert(shared.includes("stopping"));
  for (const secret of ["Private slip note", "Private Person", "7946"])
    assert(!shared.includes(secret), secret);
  await quit.updateQuitSettings(on(5), { aiSharing: false });
  assert(!JSON.stringify(await buildContextData(on(5), access, "heron")).includes("Smoking"));
  console.log("PASS the assistant sees nothing about quitting until sharing is switched on");

  /* Reminders */
  assert.equal(await quit.quitReminderDue(on(6), "12:00"), null, "off by default");
  await quit.updateQuitSettings(on(6), { reminderEnabled: true, reminderTime: "10:00" });
  assert.equal(await quit.quitReminderDue(on(6), "09:59"), null);
  // Yesterday already has slips on the first plan, so the second one is what is waiting.
  const due = await quit.quitReminderDue(on(6), "10:00");
  assert.deepEqual(due, { label: null });
  assert.doesNotMatch(quitCheckInText(due!.label), /coffee|smok|quit/i);
  await quit.updateQuitSettings(on(6), { reminderDetail: true });
  assert.deepEqual(await quit.quitReminderDue(on(6), "10:00"), { label: "Coffee" });
  await quit.updateQuitPlan(on(6), coffee.id, { status: "paused" });
  assert.equal(await quit.quitReminderDue(on(6), "10:00"), null, "nothing left to ask");
  console.log("PASS reminders are opt-in, wait for their time and name a plan only when asked");

  /* Other people, export and deletion */
  const { plan: theirs } = await plan(on(5, b), { type: "alcohol", goal: "quit", label: "Theirs" });
  for (const attempt of [
    () => quit.getQuitPlan(on(6, b), first.id),
    () => quit.updateQuitPlan(on(6, b), first.id, { label: "Taken" }),
    () => quit.deleteQuitPlan(on(6, b), first.id),
    () => quit.checkInQuitDay(on(6, b), first.id, { day: addDays(on(6).today, -1) }),
    () => quit.addQuitMoment(on(6, b), first.id, { kind: "urge" }),
    () => quit.deleteQuitMoment(on(6, b), late.moment.id),
    () => quit.updateQuitMoment(on(6, b), eased.moment.id, { helped: "person" }),
  ])
    await assert.rejects(attempt, /couldn.t find/i);
  assert.deepEqual(
    (await quit.listQuitPlans(on(6, b))).map((item) => item.id),
    [theirs.id],
  );
  assert(LIFECYCLE_HANDLERS.includes(quitLifecycleHandler));
  const files = await quitLifecycleHandler.exportFiles(a);
  assert.deepEqual(files.map((file) => file.path).sort(), [
    "quitting/days.json",
    "quitting/moments.json",
    "quitting/plans.json",
    "quitting/settings.json",
  ]);
  const exported = JSON.stringify(files);
  assert(exported.includes("Breathe easier") && exported.includes("Private Person"));
  assert(!exported.includes("Theirs") && !exported.includes("fixture-"));
  await quitLifecycleHandler.deleteData(a);
  assert.deepEqual(await quit.listQuitPlans(on(6)), []);
  assert.equal((await quit.getQuitSettings(on(6))).contactName, null);
  assert.equal((await quit.listQuitPlans(on(6, b))).length, 1);
  const kept = await entries.getEntry(on(6), about.id);
  assert.equal(kept.body, "Heron thoughts about stopping");
  console.log("PASS plans stay private to their owner, and export and deletion cover all of it");

  await close();
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
