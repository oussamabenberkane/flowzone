/** Disposable localhost fixtures only. Never loads .env or contacts a provider/push service.
 * Run: node --conditions=react-server --import tsx scripts/check-workspace.ts
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { Client } from "pg";
import type { InsertOf } from "../src/services/db-types";

async function main() {
  const database = `flowzone_check_${randomUUID().replaceAll("-", "")}`;
  const admin = new Client({
    host: "127.0.0.1",
    port: 55439,
    user: "flowzone_test",
    password: "local_fixture_only",
    database: "flowzone_data_check",
  });
  await admin.connect();
  await admin.query(`CREATE DATABASE "${database}"`);
  await admin.end();
  const url = `postgresql://flowzone_test:local_fixture_only@127.0.0.1:55439/${database}`;
  Object.assign(process.env, {
    NODE_ENV: "test",
    APP_ENV: "test",
    VERCEL_ENV: "",
    DATABASE_URL: url,
    DATABASE_URL_UNPOOLED: url,
    BETTER_AUTH_SECRET: "fixture-only-secret-with-thirty-two-characters",
    BETTER_AUTH_URL: "http://localhost:3000",
    GOOGLE_CLIENT_ID: "fixture",
    GOOGLE_CLIENT_SECRET: "fixture",
    ALLOWED_EMAILS: "a@fixture.invalid,b@fixture.invalid",
    AI_PROVIDER: "none",
    AI_API_KEY: "",
    ENABLE_TEST_LOGIN: "false",
    NUDGE_TICK_SECRET: "fixture-tick-secret-with-thirty-two-characters",
    NUDGE_TEST_CLOCK: "false",
    VAPID_PUBLIC_KEY: "",
    VAPID_PRIVATE_KEY: "",
    VAPID_SUBJECT: "",
  });
  const sql = new Client({ connectionString: url });
  await sql.connect();
  const migrations = readdirSync("drizzle")
    .filter((name) => name.endsWith(".sql"))
    .sort();
  for (const name of migrations.slice(0, 4))
    await sql.query(readFileSync(`drizzle/${name}`, "utf8"));
  await sql.query(
    `INSERT INTO "user" (id,name,email) VALUES ('fixture-a','A','a@fixture.invalid'),('fixture-b','B','b@fixture.invalid')`,
  );
  const { contextForUser } = await import("../src/server/auth/system-context");
  const { createServiceContext } = await import("../src/services/context");
  const { todayIn } = await import("../src/shared/calendar");
  const model = await import("../src/server/db/schema");
  const taskServices = await import("../src/services/tasks");
  const workspace = await import("../src/services/workspace");
  const settings = await import("../src/services/settings");
  const contracts = await import("../src/shared/workspace");
  const { createProject } = await import("../src/services/projects");
  const { createEntry } = await import("../src/services/entries");
  const { coreLifecycleHandler } = await import("../src/services/lifecycle/core");
  const { aiLifecycleHandler } = await import("../src/services/ai/lifecycle");
  const { nudgesLifecycleHandler } = await import("../src/services/nudges/lifecycle");
  const { workspaceLifecycleHandler } = await import("../src/services/workspace-lifecycle");
  const a = await createServiceContext(await contextForUser("fixture-a"));
  const b = await createServiceContext(await contextForUser("fixture-b"));
  const at = (ctx: typeof a, instant: string, zone = "America/New_York") => ({
    ...ctx,
    now: new Date(instant),
    timeZone: zone,
    today: todayIn(zone, new Date(instant)),
  });
  const day = at(a, "2026-12-11T17:00:00Z");
  const project = await createProject(a, { name: "Fixture project" });
  const task = (
    await taskServices.createTask(a, { title: "Fixture task", projectId: project.project.id })
  ).task;
  await createEntry(a, {
    kind: "note",
    title: "Fixture note",
    body: "Fixture content",
    taskId: task.id,
  });
  const recurring = (
    await taskServices.createTask(a, {
      title: "Fixture recurrence",
      recurrence: { rule: { type: "daily" }, startDate: "2026-12-01" },
    })
  ).task;
  await settings.updateConsent(a, { ai_features: true, ai_profile: true });
  await a.scope.create(model.aiProfileItems, {
    text: "Accepted fixture memory",
    status: "accepted",
    source: "user",
  });
  await a.scope.create(model.recurrenceRecords, {
    taskId: recurring.id,
    occurrenceDate: "2026-11-30",
    outcome: "skipped",
  });
  const planValues = {
    planDate: "2026-12-11",
    confirmed: true,
    confirmedAt: day.now,
  } satisfies InsertOf<typeof model.dayPlans>;
  const { row: plan } = await a.scope.create(model.dayPlans, planValues);
  await a.scope.create(model.dayPlanItems, { dayPlanId: plan.id, taskId: task.id, position: 0 });
  await a.scope.create(model.dayPlanItems, {
    dayPlanId: plan.id,
    taskId: recurring.id,
    position: 1,
  });
  const controls = {
    taskId: task.id,
    muted: true,
    snoozedUntil: new Date("2026-12-15T00:00:00Z"),
  } satisfies InsertOf<typeof model.nudgeTaskControls>;
  await a.scope.create(model.nudgeTaskControls, controls);
  await a.scope.create(model.pushSubscriptions, {
    endpoint: "https://push.fixture.invalid/never-send",
    p256dh: "fixture",
    authSecret: "fixture",
    label: "Fixture only",
  });
  const action = {
    tool: "create_task",
    tier: "low",
    status: "applied",
    summary: "Fixture action",
    undo: null,
    resolvedAt: day.now,
  } satisfies InsertOf<typeof model.aiActionLog>;
  await a.scope.create(model.aiActionLog, action);
  const oldTables = (
    await sql.query(
      "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename",
    )
  ).rows.map((row) => row.tablename as string);
  const snapshot = async () => {
    const result: Record<string, unknown> = {};
    for (const table of oldTables)
      result[table] = (await sql.query(`SELECT * FROM "${table}" ORDER BY id`)).rows;
    return result;
  };
  const before = await snapshot();
  const oldExports = async () =>
    Promise.all(
      [coreLifecycleHandler, aiLifecycleHandler, nudgesLifecycleHandler].map((handler) =>
        handler.exportFiles(a),
      ),
    );
  const beforeExport = await oldExports();
  for (const name of migrations.slice(4)) {
    const migration = readFileSync(`drizzle/${name}`, "utf8");
    assert(!/(?:^|;)\s*(DROP|TRUNCATE|UPDATE|DELETE)\b/i.test(migration), "additive SQL only");
    await sql.query(migration);
  }
  assert.deepEqual(await snapshot(), before);
  assert.deepEqual(await oldExports(), beforeExport);
  console.log("PASS additive migration: all existing fixture rows and exports unchanged");
  assert.deepEqual(
    await workspace.getWorkspacePreferences(a),
    contracts.DEFAULT_WORKSPACE_PREFERENCES,
  );
  // Saved while progress was opt-in and never chosen: on. Switched off by the person: stays off.
  const { ensureWorkspace } = workspace;
  const legacy = await ensureWorkspace(b);
  await b.scope.updateById(model.workspacePreferences, legacy.id, {
    preferences: { ...contracts.DEFAULT_WORKSPACE_PREFERENCES, progressionEnabled: false },
  });
  const inherited = await workspace.getWorkspacePreferences(b);
  assert.equal(inherited.progressionEnabled, true);
  await workspace.saveWorkspacePreferences(b, { ...inherited, intensity: "subtle" });
  assert.equal((await workspace.getWorkspacePreferences(b)).progressionEnabled, true);
  await workspace.saveWorkspacePreferences(b, { ...inherited, progressionEnabled: false });
  assert.equal((await workspace.getWorkspacePreferences(b)).progressionEnabled, false);
  console.log("PASS progress is on until a person switches it off, and their choice is kept");
  const originalConsent = (await settings.getSettings(a)).consent;
  const pref = {
    ...contracts.DEFAULT_WORKSPACE_PREFERENCES,
    progressionEnabled: true,
    focusCollectionEnabled: true,
  };
  await Promise.all([
    workspace.saveWorkspacePreferences(day, pref),
    workspace.saveWorkspacePreferences(day, pref),
  ]);
  assert.deepEqual((await settings.getSettings(a)).consent, originalConsent);
  assert.equal((await a.scope.list(model.workspacePreferences)).length, 1);
  const { createTaskSchema, updateSettingsSchema } = await import("../src/shared/api-schemas");
  assert(createTaskSchema.safeParse({ title: "Old client" }).success);
  assert(updateSettingsSchema.safeParse({ firstRunCompleted: true }).success);
  assert(!contracts.workspacePreferencesSchema.safeParse({ ...pref, userId: "fixture-b" }).success);
  console.log("PASS defaults, unchanged consents, concurrent singleton and old payloads");

  await Promise.all(Array.from({ length: 8 }, () => taskServices.completeTask(day, task.id, {})));
  assert.equal((await workspace.getWorkspaceInsights(day)).activeDays.length, 1);
  assert.equal((await workspace.getWorkspaceInsights(day)).progress.totalXp, 30);
  await taskServices.updateTask(day, task.id, { status: "pending" });
  const tomorrow = at(a, "2026-12-12T17:00:00Z");
  await taskServices.completeTask(tomorrow, task.id, {});
  assert.equal((await workspace.getWorkspaceInsights(tomorrow)).activeDays.length, 1);
  const parent = (await taskServices.createTask(day, { title: "Parent" })).task;
  const step = (await taskServices.createTask(day, { title: "Step", parentTaskId: parent.id }))
    .task;
  await taskServices.completeTask(tomorrow, step.id, {});
  const aiTask = (await taskServices.createTask(day, { title: "AI completion" })).task;
  await taskServices.completeTask({ ...tomorrow, mutationOrigin: "ai" }, aiTask.id, {});
  await taskServices.updateTask(tomorrow, aiTask.id, { status: "pending" });
  await taskServices.completeTask(tomorrow, aiTask.id, {});
  assert.equal((await workspace.getWorkspaceInsights(tomorrow)).activeDays.length, 1);
  await taskServices.completeTask(tomorrow, recurring.id, { occurrenceDate: "2026-12-01" });
  assert.equal((await workspace.getWorkspaceInsights(tomorrow)).activeDays.length, 1);
  console.log(
    "PASS concurrent daily dedup, reopen, subtasks, AI and imported/old occurrence exclusion",
  );

  const sid = randomUUID();
  await workspace.startFocus(tomorrow, sid, parent.id);
  await assert.rejects(workspace.startFocus(b, randomUUID(), parent.id), /couldn.t find/i);
  let pulse = { sequence: 1, action: "pulse" as const, visible: true, activeElapsedMs: 30_000 };
  const start = tomorrow.now.getTime();
  let summary;
  for (let sequence = 1; sequence <= 10; sequence++) {
    const ctx = at(a, new Date(start + sequence * 30_000).toISOString());
    pulse = { ...pulse, sequence };
    summary = await workspace.pulseFocus(ctx, sid, pulse);
  }
  assert.equal(summary?.activeElapsedMs, 300_000);
  assert.equal((await workspace.getWorkspaceInsights(tomorrow)).activeDays.length, 2);
  assert.equal((await workspace.getWorkspaceInsights(tomorrow)).progress.todayXp, 15);
  await workspace.pulseFocus(at(a, new Date(start + 330_000).toISOString()), sid, pulse);
  assert.equal((await workspace.getWorkspaceInsights(tomorrow)).focus[0].activeElapsedMs, 300_000);
  const missed = await workspace.pulseFocus(at(a, new Date(start + 900_000).toISOString()), sid, {
    ...pulse,
    sequence: 11,
  });
  assert.equal(missed.activeElapsedMs, 300_000);
  assert.equal(missed.state, "paused");
  const hidden = await workspace.pulseFocus(at(a, new Date(start + 910_000).toISOString()), sid, {
    ...pulse,
    sequence: 12,
    visible: false,
  });
  assert.equal(hidden.activeElapsedMs, 300_000);
  await workspace.saveWorkspacePreferences(tomorrow, { ...pref, focusCollectionEnabled: false });
  await assert.rejects(
    workspace.pulseFocus(tomorrow, sid, { ...pulse, sequence: 13 }),
    /switched off/,
  );
  await workspace.deleteFocusHistory(tomorrow);
  assert.equal((await workspace.getWorkspaceInsights(tomorrow)).focus.length, 0);
  assert.equal((await workspace.getWorkspaceInsights(tomorrow)).activeDays.length, 2);
  console.log(
    "PASS focus threshold, retry, heartbeat gap, hidden/pause, opt-out and explicit history deletion",
  );

  assert.equal(todayIn("America/New_York", new Date("2026-03-08T04:59:59Z")), "2026-03-07");
  assert.equal(todayIn("America/New_York", new Date("2026-03-08T05:00:00Z")), "2026-03-08");
  assert.equal(todayIn("America/New_York", new Date("2026-11-01T06:01:00Z")), "2026-11-01");
  assert.equal(contracts.acceptedFocusMs(pulse, 30_000, true, false), 0);
  const off = at(a, "2026-12-13T17:00:00Z");
  const offTask = (await taskServices.createTask(off, { title: "Off completion" })).task;
  await workspace.saveWorkspacePreferences(off, { ...pref, progressionEnabled: false });
  await taskServices.completeTask(off, offTask.id, {});
  await workspace.saveWorkspacePreferences(off, pref);
  await taskServices.updateTask(off, offTask.id, { status: "pending" });
  await taskServices.completeTask(off, offTask.id, {});
  assert.equal((await workspace.getWorkspaceInsights(off)).activeDays.length, 2);
  console.log(
    "PASS timezone midnight/DST, no cross-midnight focus backfill and opt-out replay exclusion",
  );

  const { runToolBatch, confirmAction, rejectAction, undoAction } =
    await import("../src/services/ai/actions");
  await workspace.saveWorkspacePreferences(off, { ...pref, autonomy: "approval-first" });
  const access = { features: true, notesJournal: false, profile: true };
  const beforeTasks = await a.scope.count(model.tasks);
  const pending = await runToolBatch(off, access, null, [
    {
      id: "fixture-call",
      name: "create_task",
      arguments: JSON.stringify({ title: "Approved fixture" }),
    },
  ]);
  assert.equal(pending[0].card?.status, "pending");
  assert.equal(await a.scope.count(model.tasks), beforeTasks);
  await confirmAction(off, pending[0].card!.id);
  assert.equal(await a.scope.count(model.tasks), beforeTasks + 1);
  await workspace.saveWorkspacePreferences(off, pref);
  const bulk = await runToolBatch(off, access, null, [
    {
      id: "bulk-fixture",
      name: "bulk_complete_tasks",
      arguments: JSON.stringify({ taskIds: [parent.id] }),
    },
  ]);
  assert.equal(bulk[0].card?.tier, "confirm");
  await rejectAction(off, bulk[0].card!.id);
  const undoTask = (await taskServices.createTask(off, { title: "Undo fixture" })).task;
  const applied = await runToolBatch(off, access, null, [
    {
      id: "undo-fixture",
      name: "complete_task",
      arguments: JSON.stringify({ taskId: undoTask.id }),
    },
  ]);
  assert.equal(applied[0].card?.status, "applied");
  await undoAction(off, applied[0].card!.id);
  await taskServices.completeTask(off, undoTask.id, {});
  assert.equal((await workspace.getWorkspaceInsights(off)).activeDays.length, 2);
  await taskServices.completeTask(off, parent.id, {});
  const grown = await workspace.getWorkspaceInsights(off);
  assert(grown.cosmeticIds.includes("river-stones"));
  assert.equal(grown.progress.totalXp, 75);
  assert.equal(grown.progress.level, 2);
  // A second task the same day adds experience to the same row, up to the daily maximum.
  for (let index = 0; index < 13; index++) {
    const extra = (await taskServices.createTask(off, { title: `Extra ${index}` })).task;
    await taskServices.completeTask(off, extra.id, {});
    if (index === 0) assert.equal((await workspace.getWorkspaceInsights(off)).progress.todayXp, 50);
  }
  const capped = await workspace.getWorkspaceInsights(off);
  assert.equal(capped.progress.todayXp, 250);
  assert.equal(capped.activeDays.length, 3);
  // Travelling west across midnight adds to the later day and never opens a second one.
  const west = (await taskServices.createTask(tomorrow, { title: "West" })).task;
  await taskServices.completeTask(tomorrow, west.id, {});
  assert.equal((await workspace.getWorkspaceInsights(off)).progress.totalXp, 295);
  console.log("PASS experience totals, daily maximum, levels and timezone rollback");
  await settings.updateConsent(a, { ai_features: false });
  await assert.rejects(
    runToolBatch(off, access, null, [
      { id: "disabled", name: "create_task", arguments: '{"title":"Must not apply"}' },
    ]),
    /switched off/,
  );
  console.log(
    "PASS server consent, approval-first writes and mandatory confirm tiers (no provider)",
  );

  const { reserveWorkspaceSuggestion, setWorkspacePresence } =
    await import("../src/services/workspace-suggestions");
  await settings.updateConsent(a, { ai_features: true });
  await settings.updateSettings(a, { quietHoursStart: "00:00", quietHoursEnd: "00:00" });
  await workspace.saveWorkspacePreferences(off, { ...pref, proactivity: "occasional" });
  await setWorkspacePresence(off, { writing: true, focusing: false });
  const request = () => ({ clientRequestId: randomUUID(), focusing: false, writing: false });
  assert.equal((await reserveWorkspaceSuggestion(off, request())).reason, "busy");
  await setWorkspacePresence(off, { writing: false, focusing: false });
  const suggestions = await Promise.all(
    Array.from({ length: 5 }, () => reserveWorkspaceSuggestion(off, request())),
  );
  assert.equal(suggestions.filter((result) => result.suggestion !== null).length, 1);
  console.log("PASS writing lease and concurrent occasional suggestion cap");

  // Every new resource uses the same scope guard, and participates in lifecycle export/delete.
  await workspace.saveWorkspacePreferences(b, pref);
  const bTask = (await taskServices.createTask(b, { title: "B owned" })).task;
  await taskServices.completeTask(b, bTask.id, {});
  await workspace.startFocus(b, randomUUID(), bTask.id);
  await b.scope.create(model.workspaceSuggestionLog, { day: b.today, slot: 1, taskId: bTask.id });
  await workspace.startFocus(off, randomUUID(), undoTask.id);
  for (const [name, table] of Object.entries(workspace.WORKSPACE_TABLES)) {
    const rows = await a.scope.list(table);
    assert(rows.length > 0, `${name} has a scope fixture`);
    for (const row of rows) {
      assert.equal(await b.scope.findById(table, row.id), null, name);
      assert.equal(await b.scope.updateById(table, row.id, {}), null, name);
      assert.equal(await b.scope.removeById(table, row.id), false, name);
    }
  }
  const exported = await workspaceLifecycleHandler.exportFiles(a);
  assert.equal(exported.length, 5);
  assert(!JSON.stringify(exported).includes("fixture-b"));
  const bBefore = await Promise.all(
    Object.values(workspace.WORKSPACE_TABLES).map((table) => b.scope.list(table)),
  );
  await workspaceLifecycleHandler.deleteData(a);
  for (const table of Object.values(workspace.WORKSPACE_TABLES))
    assert.equal(await a.scope.count(table), 0);
  assert.deepEqual(
    await Promise.all(
      Object.values(workspace.WORKSPACE_TABLES).map((table) => b.scope.list(table)),
    ),
    bBefore,
  );
  const { LIFECYCLE_HANDLERS } = await import("../src/services/lifecycle/registry");
  assert(LIFECYCLE_HANDLERS.includes(workspaceLifecycleHandler));
  console.log(
    "PASS all workspace cross-user reads/writes/deletes and lifecycle registry completeness",
  );

  const { NextRequest } = await import("next/server");
  const { proxy } = await import("../src/proxy");
  const { POST } = await import("../src/app/api/nudges/tick/route");
  assert.equal(
    proxy(new NextRequest("http://localhost/api/nudges/tick")).headers.get("x-middleware-next"),
    "1",
  );
  assert.equal(proxy(new NextRequest("http://localhost/api/nudges/tick/other")).status, 401);
  for (const secret of ["", "wrong"]) {
    assert.equal(
      (
        await POST(
          new NextRequest("http://localhost/api/nudges/tick", {
            method: "POST",
            headers: { "x-flowzone-tick-secret": secret },
          }),
        )
      ).status,
      401,
    );
  }
  const { env } = await import("../src/server/env");
  const configured = env.nudgeTickSecret;
  env.nudgeTickSecret = undefined;
  assert.equal(
    (await POST(new NextRequest("http://localhost/api/nudges/tick", { method: "POST" }))).status,
    404,
  );
  env.nudgeTickSecret = configured;
  // Correct secret with forbidden test clock proves reachability without running delivery.
  assert.equal(
    (
      await POST(
        new NextRequest("http://localhost/api/nudges/tick?asOf=2026-12-11T00:00:00Z", {
          method: "POST",
          headers: { "x-flowzone-tick-secret": configured! },
        }),
      )
    ).status,
    404,
  );
  console.log(
    "PASS exact scheduler proxy exemption and missing/wrong/unconfigured secret guards; no pushes",
  );
  await sql.end();
  await (
    globalThis as unknown as { __flowzonePool: { end(): Promise<void> } }
  ).__flowzonePool.end();
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
