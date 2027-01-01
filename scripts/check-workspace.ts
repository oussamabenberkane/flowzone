/** Disposable localhost fixtures only. Never loads .env or contacts a provider/push service.
 * Run: node --conditions=react-server --import tsx scripts/check-workspace.ts
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { InsertOf } from "../src/services/db-types";
import { MIGRATIONS, openFixtureDatabase } from "./check-fixture";

async function main() {
  const { sql, addPeople, close } = await openFixtureDatabase();
  for (const migration of MIGRATIONS.slice(0, 4)) await sql.query(migration.text);
  await addPeople();
  const { contextForUser } = await import("../src/server/auth/system-context");
  const { createServiceContext } = await import("../src/services/context");
  const { todayIn } = await import("../src/shared/calendar");
  const model = await import("../src/server/db/schema");
  const taskServices = await import("../src/services/tasks");
  const workspace = await import("../src/services/workspace");
  const settings = await import("../src/services/settings");
  const contracts = await import("../src/shared/workspace");
  const { createProject } = await import("../src/services/projects");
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
  // Written the old way, because today's code no longer makes notes.
  await sql.query(
    `INSERT INTO entries (user_id,kind,title,body,entry_date,task_id) VALUES
      ('fixture-a','note','Fixture note','Fixture content','2026-12-01',$1),
      ('fixture-a','journal',NULL,'Fixture journal','2026-12-02',NULL)`,
    [task.id],
  );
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
  // The core export reads the newest columns, so it is checked after the last migration.
  const oldExports = async () =>
    Promise.all(
      [aiLifecycleHandler, nudgesLifecycleHandler].map((handler) => handler.exportFiles(a)),
    );
  const beforeExport = await oldExports();
  const notesToJournal = `UPDATE "entries" SET "was_note" = true, "kind" = 'journal' WHERE "kind" = 'note';`;
  const additive = (text: string) =>
    assert(!/(?:^|;)\s*(DROP|TRUNCATE|UPDATE|DELETE)\b/i.test(text), "additive SQL only");
  for (const migration of MIGRATIONS.slice(4)) {
    // One reviewed change to existing rows is allowed, and it is undone below.
    additive(migration.text.replace(/^--(?!>).*$/gm, "").replace(notesToJournal, ""));
    await sql.query(migration.text);
  }
  const { entries: movedEntries, ...afterRest } = await snapshot();
  const { entries: oldEntries, ...beforeRest } = before;
  assert.deepEqual(afterRest, beforeRest);
  assert.deepEqual(
    movedEntries,
    (oldEntries as { kind: string }[]).map((entry) => ({
      ...entry,
      kind: "journal",
      was_note: entry.kind === "note",
      mood: null,
      quit_plan_id: null,
    })),
  );
  assert.deepEqual(await oldExports(), beforeExport);
  const core = JSON.stringify(await coreLifecycleHandler.exportFiles(a));
  assert(core.includes("Fixture content") && core.includes("Fixture journal"));
  // The way back, exactly as written in the migration.
  const undo = `UPDATE "entries" SET "kind" = 'note' WHERE "was_note";`;
  assert(MIGRATIONS.some((migration) => migration.text.includes(undo)));
  await sql.query("BEGIN");
  await sql.query(undo);
  const undone = await sql.query("SELECT id, kind FROM entries ORDER BY id");
  assert.deepEqual(
    undone.rows,
    (oldEntries as { id: string; kind: string }[]).map(({ id, kind }) => ({ id, kind })),
  );
  await sql.query("ROLLBACK");
  console.log("PASS migrations: rows and exports unchanged, notes moved to the journal and back");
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
  await close();
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
