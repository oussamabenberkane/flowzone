/** Run with `--conditions=react-server`, because the provider is server-only. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { standinProvider } from "./standin";
import { isNo, isYes } from "../../../shared/answers";
import { offerText, openOffer, plannedTasks } from "./standin-language";
import { collectProvider, type NeutralMessage } from "./types";

const PLAN = "i have a basketball session then coding";
const OFFER = "“Basketball session”, then “Coding”. Want me to add both, in that order?";

type Line = ["user" | "assistant", string];

async function reply(lines: Line[], context: object = {}, after: NeutralMessage[] = []) {
  const { text, toolCalls } = await collectProvider(standinProvider(), {
    purpose: "chat",
    messages: [
      { role: "system", content: "Rules" },
      { role: "system", content: `CONTEXT_JSON:${JSON.stringify(context)}\nData.` },
      ...lines.map(([role, content]): NeutralMessage => ({ role, content })),
      ...after,
    ],
    maxTokens: 100,
  });
  return {
    text,
    calls: toolCalls.map((call) => ({ name: call.name, args: JSON.parse(call.arguments) })),
  };
}

const titles = (text: string) => plannedTasks(text)?.map((task) => task.title) ?? null;

test("plain statements become tasks in the order they were said", () => {
  assert.deepEqual(titles(PLAN), ["Basketball session", "Coding"]);
  assert.deepEqual(titles("I have a call, lunch and a review."), ["Call", "Lunch", "Review"]);
  assert.deepEqual(titles("I’ve got a meeting, then I need to email Sam"), [
    "Meeting",
    "Email Sam",
  ]);
  assert.deepEqual(titles("gym and then groceries, after that dinner"), [
    "Gym",
    "Groceries",
    "Dinner",
  ]);
  assert.deepEqual(titles("I need to buy milk, eggs and bread"), ["Buy milk, eggs and bread"]);
  assert.deepEqual(titles("i'm playing basketball then coding"), ["Playing basketball", "Coding"]);
});

test("a day carries forward until another is given", () => {
  assert.deepEqual(plannedTasks("Tomorrow I have a dentist appointment then shopping"), [
    { title: "Dentist appointment", day: "tomorrow" },
    { title: "Shopping", day: "tomorrow" },
  ]);
  assert.equal(
    offerText(plannedTasks("Tomorrow I have a call then shopping")!),
    "“Call”, then “Shopping”. Want me to add both for tomorrow, in that order?",
  );
  assert.deepEqual(plannedTasks("gym then dinner tomorrow"), [
    { title: "Gym", day: null },
    { title: "Dinner", day: "tomorrow" },
  ]);
});

test("questions, feelings, answers and small talk are not plans", () => {
  for (const text of [
    "what should I do then?",
    "I'm so tired today",
    "I have no energy",
    "I had a bad day",
    "do it",
    "never mind",
    "hello",
    "",
  ]) {
    assert.equal(plannedTasks(text), null, text);
  }
});

test("short answers are recognised, and longer requests are not", () => {
  for (const text of ["do it", "Yes!", "go ahead", "ok, do it please", "yes add them", "sure"])
    assert.equal(isYes(text), true, text);
  for (const text of ["", "add buy oat milk", "do the laundry", "yes but not coding"])
    assert.equal(isYes(text), false, text);
  assert.equal(isNo("No thanks"), true);
  assert.equal(isNo("no milk left"), false);
});

test("a plan is offered first, and changes nothing", async () => {
  assert.deepEqual(await reply([["user", PLAN]]), { text: OFFER, calls: [] });
});

test("do it, yes and go ahead add the offered tasks in order", async () => {
  for (const answer of ["do it", "yes", "Go ahead."]) {
    const { calls } = await reply(
      [
        ["user", PLAN],
        ["assistant", OFFER],
        ["user", answer],
      ],
      { today: "2026-12-23" },
    );
    assert.deepEqual(calls, [
      { name: "create_task", args: { title: "Basketball session", dueDate: null } },
      { name: "create_task", args: { title: "Coding", dueDate: null } },
    ]);
  }
});

test("a date in the plan reaches the task", async () => {
  const plan = "I have a dentist appointment tomorrow";
  const { calls } = await reply(
    [
      ["user", plan],
      ["assistant", offerText(plannedTasks(plan)!)],
      ["user", "yes"],
    ],
    { today: "2026-12-31" },
  );
  assert.deepEqual(calls[0]?.args, { title: "Dentist appointment", dueDate: "2027-01-01" });
});

test("an offer is used once, and only when it was really made", () => {
  const plan = { role: "user", content: PLAN } as const;
  const offer = { role: "assistant", content: OFFER } as const;
  assert.equal(openOffer([plan, offer])?.justMade, true);
  const later = [
    plan,
    offer,
    { role: "user", content: "hi" },
    { role: "assistant", content: "Hello." },
  ];
  assert.equal(openOffer(later as Parameters<typeof openOffer>[0])?.justMade, false);
  assert.equal(openOffer([plan, offer, { role: "user", content: "do it" }]), null);
  assert.equal(openOffer([plan, offer, { role: "user", content: "no" }]), null);
  assert.equal(openOffer([plan, { role: "assistant", content: "Something else." }]), null);
});

test("with nothing offered, a yes gets one question", async () => {
  const { text, calls } = await reply([["user", "do it"]]);
  assert.equal(text, "Happy to. What would you like me to add or plan?");
  assert.deepEqual(calls, []);
});

test("a typed yes never confirms a held change, and points to its card", async () => {
  const context = { waiting: ["Delete a task"] };
  const held = await reply([["user", "do it"]], context);
  assert.match(held.text, /“Delete a task” needs a tap/);
  assert.deepEqual(held.calls, []);
  const newer = await reply(
    [
      ["user", PLAN],
      ["assistant", OFFER],
      ["user", "do it"],
    ],
    context,
  );
  assert.equal(newer.calls.length, 2);
});

test("the reply after tools covers every result and never calls a held change done", async () => {
  const tool = (content: object): NeutralMessage => ({
    role: "tool",
    toolCallId: "abcdefghi",
    content: JSON.stringify(content),
  });
  const added = await reply([["user", "do it"]], {}, [
    tool({ ok: true, summary: "Added “Basketball session”." }),
    tool({ ok: true, summary: "Added “Coding”." }),
  ]);
  assert.equal(added.text, "Added “Basketball session”. Added “Coding”.");
  const held = await reply([["user", "delete tap"]], {}, [
    tool({ ok: true, status: "waiting_for_confirmation" }),
  ]);
  assert.match(held.text, /^Nothing has changed yet\./);
});

test("the documented phrases still work, with or without a polite opening", async () => {
  const tasks = [{ id: "1", title: "Fix the bathroom tap", status: "pending" }];
  assert.deepEqual((await reply([["user", "add buy oat milk"]])).calls, [
    { name: "create_task", args: { title: "buy oat milk" } },
  ]);
  assert.deepEqual((await reply([["user", "can you add buy oat milk?"]])).calls, [
    { name: "create_task", args: { title: "buy oat milk" } },
  ]);
  assert.equal((await reply([["user", "delete tap"]], { tasks })).calls[0]?.name, "delete_task");
  assert.equal((await reply([["user", "plan my day"]], { tasks })).calls[0]?.name, "move_to_today");
});

test("anything else gets a reply about what was written, not a command list", async () => {
  const said = "The neighbours were loud again last night";
  const { text } = await reply([["user", said]]);
  assert.match(text, /The neighbours were loud again last night/);
  for (const other of [said, "I'm overwhelmed", "what's the weather?", "hi"]) {
    assert.doesNotMatch((await reply([["user", other]])).text, /add, note, complete/);
  }
});
