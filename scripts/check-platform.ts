/** Focused VM tests of actual modules; no browser, E2E library, network or user storage. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import vm from "node:vm";
import ts from "typescript";

/** The last commit before the account-safety fixes, so the original faults can be reproduced. */
const BASELINE = "a35b2bd^";
const read = (path: string, baseline = false) =>
  baseline
    ? execFileSync("git", ["show", `${BASELINE}:${path}`], { encoding: "utf8" })
    : readFileSync(path, "utf8");
const tick = () => new Promise((resolve) => setImmediate(resolve));
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}
const react = {
  useCallback: (fn: unknown) => fn,
  useEffect: (fn: () => void) => fn(),
  useSyncExternalStore: (_subscribe: unknown, get: () => unknown) => get(),
};
function moduleFrom(
  path: string,
  imports: Record<string, unknown>,
  baseline = false,
  globals: Record<string, unknown> = {},
) {
  const exports: Record<string, (...args: never[]) => unknown> = {};
  const context = vm.createContext({
    exports,
    require: (name: string) => {
      if (!(name in imports)) throw new Error(`Unexpected import ${name}`);
      return imports[name];
    },
    console,
    navigator: { onLine: false },
    crypto: { randomUUID: () => "fixture-request" },
    DOMException,
    Promise,
    Set,
    Map,
    ...globals,
  });
  vm.runInContext(
    ts.transpileModule(read(path, baseline), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    context,
  );
  // The VM deliberately erases application signatures at the test boundary.
  return exports as Record<string, (...args: unknown[]) => any>; // eslint-disable-line @typescript-eslint/no-explicit-any
}
function memoryDb() {
  const stores = new Map<string, Map<string, object>>();
  const store = (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    return stores.get(name)!;
  };
  return {
    CAPTURES: "captures",
    SNAPSHOTS: "snapshots",
    stores,
    getAll: async (name: string) => [...store(name).values()],
    getOne: async (name: string, key: string) => store(name).get(key),
    putOne: async (name: string, row: { key?: string; clientRequestId?: string }) =>
      store(name).set(row.key ?? row.clientRequestId!, row),
    deleteOne: async (name: string, key: string) => store(name).delete(key),
    clearStore: async (name: string) => store(name).clear(),
  };
}
async function snapshots() {
  for (const baseline of [true, false]) {
    const db = memoryDb();
    const owner = moduleFrom("src/ui/data/owner.ts", {});
    const snapshot = moduleFrom(
      "src/ui/offline/snapshot.ts",
      { "./db": db, "@/ui/data/owner": owner },
      baseline,
    );
    owner.changeDataOwner("a");
    await snapshot.saveTodaySnapshot({ private: "A task" }, {});
    owner.changeDataOwner("b");
    const result = await snapshot.loadTodaySnapshot();
    if (baseline) assert.equal(result.today.private, "A task");
    else assert.equal(result, undefined);
  }
  console.log(
    "PASS reproduced baseline unscoped Today leak; owner-keyed snapshot refuses another account",
  );
}
async function captureQueue() {
  for (const baseline of [true, false]) {
    const db = memoryDb();
    const parsed = deferred<{ title: string }>();
    let currentAccount = "a";
    const writes: string[] = [];
    class ApiRequestError extends Error {
      constructor(input: { message: string }) {
        super(input.message);
      }
    }
    const client = {
      ApiRequestError,
      isNetworkError: () => false,
      messageFor: (error: unknown) =>
        error instanceof ApiRequestError ? error.message : "Something went wrong",
    };
    const owner = moduleFrom("src/ui/data/owner.ts", {});
    const queue = moduleFrom(
      "src/ui/offline/capture-queue.ts",
      {
        react,
        "./db": db,
        "@/ui/api/client": client,
        "@/ui/data/query": { clearQueryCache: () => undefined, invalidate: async () => undefined },
        "@/ui/data/owner": owner,
        "@/ui/api/resources": {
          parseQuickAdd: async () => parsed.promise,
          createTask: async () => {
            writes.push(currentAccount);
          },
          createEntry: async () => undefined,
          createProject: async () => ({ id: "project" }),
        },
      },
      baseline,
    );
    await assert.rejects(queue.saveCapture({ text: "Before readiness" }), (error) => {
      assert.equal(
        client.messageFor(error),
        baseline
          ? "Something went wrong"
          : "We're still checking who is signed in. Please try again in a moment.",
      );
      return true;
    });
    queue.setCaptureOwner("a");
    await tick();
    await queue.saveCapture({ text: "A task", clientRequestId: "a-capture" });
    await db.putOne("captures", { clientRequestId: "b-capture", owner: "b" } as {
      clientRequestId: string;
    });
    const flushing = queue.flushCaptures();
    await tick();
    currentAccount = "b";
    queue.setCaptureOwner("b");
    parsed.resolve({ title: "Parsed A" });
    await flushing;
    assert.deepEqual(writes, baseline ? ["b"] : []);
    if (!baseline) {
      await queue.clearDeviceCaptures();
      assert.equal((await db.getAll("captures")).length, 1);
      assert(await db.getOne("captures", "a-capture"));
    }
  }
  console.log(
    "PASS reproduced auth-readiness masking and cross-account queued write; fixed owner checks and scoped sign-out cleanup",
  );
}
async function queries() {
  for (const baseline of [true, false]) {
    const query = moduleFrom("src/ui/data/query.ts", { react }, baseline);
    const response = deferred<string>();
    query.useQuery("today", () => response.promise);
    if (!baseline) query.clearQueryCache();
    response.resolve("A private data");
    await tick();
    const state = query.useQuery("today", async () => "B data");
    assert.equal(state.data, baseline ? "A private data" : undefined);
  }
  console.log(
    "PASS reproduced stale query data across account switches; generation reset rejects delayed reads",
  );
}
/**
 * The real owner, query, client and queue modules together, as one page load uses them. The
 * server answers each request for the account in the session cookie, and refuses a request that
 * names another owner (src/server/http/route.ts).
 */
async function firstIdentification() {
  function openPage(cookie: string | null, userId: string) {
    const page = { cookie, visited: [] as string[] };
    const sent: Array<{ owner: string | undefined; answer: () => void }> = [];
    const fetch = (_url: string, init: { headers: Record<string, string> }) => {
      const owner = init.headers["x-flowzone-owner"];
      const from = page.cookie;
      const response = deferred<Response>();
      const refuse = (code: string, status: number) =>
        Response.json({ error: { code } }, { status });
      sent.push({
        owner,
        answer: () =>
          response.resolve(
            from === null
              ? refuse("unauthenticated", 401)
              : owner !== undefined && owner !== from
                ? refuse("not_found", 404)
                : Response.json(`${from} tasks`),
          ),
      });
      return response.promise;
    };
    const location = { assign: (path: string) => page.visited.push(path) };
    const owner = moduleFrom("src/ui/data/owner.ts", {});
    // Effects are run by hand below, in the order React runs them.
    const query = moduleFrom("src/ui/data/query.ts", {
      react: { ...react, useEffect: () => undefined },
    });
    const client = moduleFrom(
      "src/ui/api/client.ts",
      {
        "@/shared/errors": { DEFAULT_ERROR_MESSAGE: { unauthenticated: "", not_found: "" } },
        "@/shared/auth": { SIGN_IN_PATH: "/sign-in" },
        "@/ui/data/owner": owner,
      },
      false,
      { fetch, window: { location } },
    );
    const queue = moduleFrom("src/ui/offline/capture-queue.ts", {
      react,
      "./db": memoryDb(),
      "@/ui/api/client": client,
      "@/ui/data/query": query,
      "@/ui/data/owner": owner,
      "@/ui/api/resources": {},
    });
    const load = () => client.apiRequest("GET", "/api/today");
    const shown = () => query.useQuery("today", load).data;
    shown(); // Render, then the shell's layout effect, then the screen's loading effect.
    queue.setCaptureOwner(userId);
    void query.revalidate("today", load);
    return { page, sent, queue, shown };
  }
  const settle = async () => {
    for (let i = 0; i < 10; i += 1) await tick();
  };

  // The same person: one request, naming its owner, and nothing shown is ever taken away.
  for (const answerFirst of [true, false]) {
    const { sent, queue, shown } = openPage("a", "a");
    assert.deepEqual(
      sent.map((request) => request.owner),
      ["a"],
    );
    if (answerFirst) {
      sent[0].answer();
      await settle();
      assert.equal(shown(), "a tasks");
    }
    queue.confirmCaptureOwner("a");
    if (answerFirst) assert.equal(shown(), "a tasks");
    else sent[0].answer();
    await settle();
    assert.equal(shown(), "a tasks");
    assert.equal(sent.length, 1);
  }

  // The page was rendered for A, but the session is now B's: nothing is shown until B is known.
  {
    const { sent, queue, shown } = openPage("b", "a");
    sent[0].answer();
    await settle();
    assert.equal(shown(), undefined);
    queue.confirmCaptureOwner("b");
    assert.equal(sent[1].owner, "b");
    sent[1].answer();
    await settle();
    assert.equal(shown(), "b tasks");
  }

  // A's data is on screen, or an answer for A is still on its way, when B is identified.
  for (const loaded of [true, false]) {
    const { page, sent, queue, shown } = openPage("a", "a");
    if (loaded) {
      sent[0].answer();
      await settle();
      assert.equal(shown(), "a tasks");
    }
    page.cookie = "b";
    queue.confirmCaptureOwner("b");
    assert.equal(shown(), undefined);
    if (!loaded) {
      sent[0].answer();
      await settle();
      assert.equal(shown(), undefined);
    }
    sent[1].answer();
    await settle();
    assert.equal(shown(), "b tasks");
  }

  // Signed out: everything is cleared, and the server's 401 leads to the sign-in page.
  {
    const { page, sent, queue, shown } = openPage("a", "a");
    sent[0].answer();
    await settle();
    page.cookie = null;
    queue.confirmCaptureOwner(null);
    assert.equal(shown(), undefined);
    sent[1].answer();
    await settle();
    assert.equal(shown(), undefined);
    assert.deepEqual(page.visited, ["/sign-in"]);
  }
  console.log(
    "PASS first identification keeps what is shown and asks once; another account or a sign-out still clears everything",
  );
}
async function workers() {
  for (const baseline of [true, false]) {
    const pending = deferred<Response>();
    const timers: Array<() => void> = [];
    const jobs: Promise<unknown>[] = [];
    const maps = new Map<string, Map<string, Response>>();
    const caches = {
      keys: async () => [...maps.keys()],
      delete: async (name: string) => maps.delete(name),
      open: async (name: string) => {
        if (!maps.has(name)) maps.set(name, new Map());
        const map = maps.get(name)!;
        return {
          keys: async () => [...map.keys()],
          put: async (key: string, value: Response) => {
            map.set(key, value);
          },
          match: async (key: string) => map.get(key),
          delete: async (key: string) => map.delete(key),
        };
      },
    };
    const listeners: Record<string, (event: unknown) => void> = {};
    const context = vm.createContext({
      self: {
        addEventListener: (name: string, fn: (event: unknown) => void) => {
          listeners[name] = fn;
        },
        location: { origin: "https://fixture.invalid" },
        clients: { claim: async () => undefined },
        skipWaiting: () => undefined,
      },
      caches,
      importScripts: () => undefined,
      fetch: () => pending.promise,
      Response,
      URL,
      Map,
      Promise,
      setTimeout: (fn: () => void) => {
        timers.push(fn);
        return timers.length;
      },
      clearTimeout: () => undefined,
    });
    vm.runInContext(read("public/sw.js", baseline), context);
    const cacheName = baseline ? "flowzone-static-v2" : "flowzone-static-v3";
    await (await caches.open(cacheName)).put("asset", new Response("cached asset"));
    const result: Promise<Response> = vm.runInContext("networkFirstAsset", context)("asset", {
      waitUntil: (job: Promise<unknown>) => jobs.push(job),
    });
    await tick();
    for (const fn of timers) fn();
    let settled = false;
    void result.then(() => {
      settled = true;
    });
    await tick();
    assert.equal(settled, !baseline);
    if (!baseline) assert.equal(await (await result).text(), "cached asset");
    pending.resolve(new Response("fresh asset"));
    await result;
    await Promise.all(jobs);
    assert.equal(
      await (await (await caches.open(cacheName)).match("asset"))!.text(),
      "fresh asset",
    );
    if (!baseline) {
      listeners.message({
        data: { type: "FLOWZONE_OWNER", owner: "a" },
        source: { id: "client-a" },
        waitUntil: (job: Promise<unknown>) => jobs.push(job),
      });
      await vm.runInContext("networkFirstPage", context)("page", "client-a", {
        waitUntil: (job: Promise<unknown>) => jobs.push(job),
      });
      assert(maps.has("flowzone-pages-v3-a"));
      listeners.message({
        data: { type: "FLOWZONE_CLEAR_PAGES" },
        waitUntil: (job: Promise<unknown>) => jobs.push(job),
      });
      await Promise.all(jobs);
      assert(!maps.has("flowzone-pages-v3-a"));
    }
  }
  console.log(
    "PASS reproduced slow-worker asset stall; bounded fallback, late cache refresh and private-page cleanup",
  );
}
async function main() {
  await snapshots();
  await captureQueue();
  await queries();
  await firstIdentification();
  await workers();
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
