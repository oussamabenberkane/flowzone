import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as tick } from "node:timers/promises";
import type { SearchResultView } from "@/shared/views";
import { scheduleSearch } from "./search-request";

const empty: SearchResultView = { tasks: [], entries: [] };

test("a late result cannot replace the newer query even when transport ignores abort", async () => {
  let finishOld!: (result: SearchResultView) => void;
  let oldSignal!: AbortSignal;
  const updates: string[] = [];
  const cancel = scheduleSearch({
    query: "old",
    delay: 0,
    search: (_query, { signal }) => {
      oldSignal = signal;
      return new Promise((resolve) => {
        finishOld = resolve;
      });
    },
    onLoading: () => {},
    onResults: () => updates.push("old"),
    onError: () => updates.push("old error"),
  });
  await tick(10);
  cancel();
  const stopNew = scheduleSearch({
    query: "new",
    delay: 0,
    search: async () => empty,
    onLoading: () => {},
    onResults: () => updates.push("new"),
    onError: () => updates.push("new error"),
  });
  await tick(10);
  finishOld(empty);
  await tick(0);
  assert.equal(oldSignal.aborted, true);
  assert.deepEqual(updates, ["new"]);
  stopNew();
});

test("closing before debounce sends no request; cancellation suppresses late failures", async () => {
  let requests = 0;
  const unexpected = () => {
    throw new Error("Canceled request notified UI");
  };
  const cancel = scheduleSearch({
    query: "draft",
    delay: 20,
    search: async () => {
      requests++;
      return empty;
    },
    onLoading: unexpected,
    onResults: unexpected,
    onError: unexpected,
  });
  cancel();
  await tick(30);
  assert.equal(requests, 0);
  let reject!: (error: unknown) => void;
  const stop = scheduleSearch({
    query: "draft",
    delay: 0,
    search: () =>
      new Promise((_resolve, fail) => {
        reject = fail;
      }),
    onLoading: () => {},
    onResults: unexpected,
    onError: unexpected,
  });
  await tick(10);
  stop();
  reject(new Error("Network failed after closing"));
  await tick(0);
});

test("an active request reports failures so the UI can offer retry", async () => {
  const failure = new Error("Unavailable");
  const errors: unknown[] = [];
  const stop = scheduleSearch({
    query: "brief",
    delay: 0,
    search: async () => {
      throw failure;
    },
    onLoading: () => {},
    onResults: () => assert.fail("Unexpected results"),
    onError: (error) => errors.push(error),
  });
  await tick(10);
  assert.deepEqual(errors, [failure]);
  stop();
});
