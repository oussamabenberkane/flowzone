import assert from "node:assert/strict";
import { test } from "node:test";
import { requestCurrentPage } from "./page-request";

test("a refresh discards an earlier page success and failure", async () => {
  const original = {};
  let current = original;
  let resolve!: (page: string[]) => void;
  const result: unknown[] = [];
  const pending = requestCurrentPage(
    original,
    () => current,
    () =>
      new Promise<string[]>((done) => {
        resolve = done;
      }),
    (page) => result.push(page),
    (error) => result.push(error),
  );
  current = {};
  resolve(["old task"]);
  await pending;
  await requestCurrentPage(
    original,
    () => current,
    async () => {
      throw new Error("old failure");
    },
    (page) => result.push(page),
    (error) => result.push(error),
  );
  assert.deepEqual(result, []);
});
test("current failure stays actionable and a retry can append its page", async () => {
  const base = {};
  const problem = new Error("offline");
  const result: unknown[] = [];
  await requestCurrentPage(
    base,
    () => base,
    async () => {
      throw problem;
    },
    (page) => result.push(page),
    (error) => result.push(error),
  );
  await requestCurrentPage(
    base,
    () => base,
    async () => ["next task"],
    (page) => result.push(page),
    (error) => result.push(error),
  );
  assert.deepEqual(result, [problem, ["next task"]]);
});
