import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { FocusRecorder } from "./focus-recorder";
/** HTTP adapter integration, no browser/E2E runner. Disposable localhost database only. */
assert.equal(
  process.env.FLOWZONE_DISPOSABLE_FOCUS_CHECK,
  "true",
  "Start the documented fixture server and explicitly enable this disposable check.",
);
const base = "http://127.0.0.1:3003";
const login = await fetch(base + "/api/auth/demo-login", {
  method: "POST",
  headers: { Origin: base, "Content-Type": "application/json" },
  body: "{}",
});
assert.equal(login.status, 200);
const cookie = login.headers
  .getSetCookie()
  .map((c) => c.split(";")[0])
  .join("; ");
async function request(path: string, method = "GET", body?: unknown) {
  const r = await fetch(base + path, {
    method,
    headers: { Cookie: cookie, Origin: base, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  assert.ok(r.ok, `${method} ${path}: ${r.status}`);
  return r.status === 204 ? null : await r.json();
}
const today = await request("/api/today");
const taskId = today.plan.tasks[0].id;
const prefs = await request("/api/workspace/preferences");
assert.equal(prefs.focusCollectionEnabled, false);
await request("/api/workspace/preferences", "PUT", { ...prefs, focusCollectionEnabled: true });
let failed = false;
const id = randomUUID();
const recorder = new FocusRecorder(
  id,
  taskId,
  {
    start: (sessionId, taskId) => request("/api/workspace/focus", "POST", { sessionId, taskId }),
    pulse: (id, pulse) => request(`/api/workspace/focus/${id}`, "POST", pulse),
  },
  () => {
    failed = true;
  },
);
await recorder.send("resume", 0, true);
await new Promise((r) => setTimeout(r, 15_000));
await recorder.send("pulse", 15_000, true);
await recorder.send("pause", 15_000, false);
await recorder.send("resume", 15_000, true);
await recorder.send("end", 15_000, true);
assert.equal(failed, false);
const insights = await request("/api/workspace/insights");
const session = insights.focus.find((s: { sessionId: string }) => s.sessionId === id);
assert.equal(session.state, "ended");
assert.equal(session.sequence, 4);
assert.ok(session.activeElapsedMs >= 14_000 && session.activeElapsedMs <= 15_000);
await request("/api/workspace/presence", "POST", { focusing: true, writing: false });
await request("/api/workspace/presence", "POST", { focusing: false, writing: true });
await request("/api/workspace/presence", "POST", { focusing: false, writing: false });
await request("/api/workspace/preferences", "PUT", prefs);
console.log(
  JSON.stringify({
    result: "PASS",
    sequence: session.sequence,
    activeElapsedMs: session.activeElapsedMs,
    state: session.state,
    collectionRestored: false,
    presence: "focus/writing/release accepted",
  }),
);
