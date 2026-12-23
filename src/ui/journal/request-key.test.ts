import assert from "node:assert/strict";
import { test } from "node:test";
import { EntryRequestKey } from "./request-key";

test("an uncertain create reuses its key, then the next entry gets a fresh one", () => {
  const request = new EntryRequestKey();
  const first = request.get();
  assert.equal(request.get(), first);
  request.release();
  const second = request.get();
  assert.notEqual(second, first);
  assert.equal(request.get(), second);
});
