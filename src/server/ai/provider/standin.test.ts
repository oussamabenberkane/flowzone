/** Run with `--conditions=react-server`, because the provider is server-only. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { standinProvider } from "./standin";
import { isNo, isYes } from "../../../shared/answers";
import {
  asksForEntry,
  JOURNAL_MORE,
  offerText,
  openOffer,
  plannedTasks,
  tidied,
} from "./standin-language";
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

/* ----- Journal requests, corrections and next steps ----- */

const ASK = "write me a journal entry about me reading dostoyevsky";
const ENTRY = {
  name: "add_journal_entry",
  args: { title: "Reading dostoyevsky", body: "I've been reading dostoyevsky." },
};

test("a journal entry is written at once, however it is asked for", async () => {
  for (const text of [
    ASK,
    "Can you write a journal entry about reading dostoyevsky?",
    "add a journal entry about me reading dostoyevsky",
    "I want you to write a journal entry about reading dostoyevsky.",
    "journal about reading dostoyevsky",
  ]) {
    assert.deepEqual((await reply([["user", text]])).calls, [ENTRY], text);
  }
  for (const text of [
    "journal I finished the report",
    "write in my journal that I finished the report",
    "add to my journal: I finished the report",
    "save I finished the report to my journal",
  ]) {
    assert.deepEqual(
      (await reply([["user", text]])).calls,
      [{ name: "add_journal_entry", args: { body: "I finished the report" } }],
      text,
    );
  }
});

test("a correction applies to what was said before, never to its own words", async () => {
  const wrong = "You mentioned something. Is there a part of that you'd like to turn into a task?";
  for (const text of [
    "no into a journal entry",
    "No, a journal entry",
    "not a task, a journal entry",
    "make it a journal entry instead",
    "put that in my journal",
  ]) {
    const { calls } = await reply([
      ["user", ASK],
      ["assistant", wrong],
      ["user", text],
    ]);
    assert.deepEqual(calls, [ENTRY], text);
  }
  const { calls } = await reply([
    ["user", "The neighbours were loud"],
    ["assistant", "Something."],
    ["user", "no, make it a task"],
  ]);
  assert.deepEqual(calls[0], {
    name: "create_task",
    args: { title: "The neighbours were loud", dueDate: null },
  });
});

test("a correction that is not understood is never offered as a task", async () => {
  const { text, calls } = await reply([
    ["user", PLAN],
    ["assistant", OFFER],
    ["user", "no the other thing"],
  ]);
  assert.equal(text, "Okay, not that. Should it be a task or a journal entry?");
  assert.deepEqual(calls, []);
});

test("an entry without a topic gets one question, and the answer is saved", async () => {
  const asked = await reply([["user", "write a journal entry"]]);
  assert.equal(asked.text, "Happy to. What should the entry be about?");
  const { calls } = await reply([
    ["user", "write a journal entry"],
    ["assistant", asked.text],
    ["user", "me reading dostoyevsky"],
  ]);
  assert.deepEqual(calls, [ENTRY]);
});

test("tasks that mention a journal stay tasks", async () => {
  assert.equal((await reply([["user", "add journal to my bag"]])).calls[0]?.name, "create_task");
  assert.equal((await reply([["user", "add buy a journal"]])).calls[0]?.name, "create_task");
  assert.deepEqual((await reply([["user", "how do I write a journal entry?"]])).calls, []);
});

test("direct requests add the task with its day", async () => {
  for (const text of ["remind me to call mum tomorrow", "add call mum for tomorrow"]) {
    assert.deepEqual(
      (await reply([["user", text]], { today: "2026-12-31" })).calls,
      [{ name: "create_task", args: { title: "call mum", dueDate: "2027-01-01" } }],
      text,
    );
  }
});

test("a thought is offered to the journal, and yes saves it", async () => {
  const said = "The neighbours were loud again last night";
  const { text } = await reply([["user", said]]);
  const { calls } = await reply([
    ["user", said],
    ["assistant", text],
    ["user", "yes"],
  ]);
  assert.deepEqual(calls, [{ name: "add_journal_entry", args: { body: said } }]);
});

test("asked what to do, it names one open task and yes puts it on Today", async () => {
  const tasks = [
    { id: "1", title: "Someday", status: "pending", dueDate: null },
    { id: "2", title: "Pay rent", status: "pending", dueDate: "2026-12-24" },
    { id: "3", title: "Old", status: "completed", dueDate: "2026-01-01" },
  ];
  for (const said of ["what should I do?", "I'm so overwhelmed"]) {
    const { text } = await reply([["user", said]], { tasks });
    assert.match(text, /Want me to put “Pay rent” on Today\?$/);
    const lines: Line[] = [
      ["user", said],
      ["assistant", text],
    ];
    const yes = await reply([...lines, ["user", "yes"]], { tasks });
    assert.deepEqual(yes.calls, [{ name: "move_to_today", args: { taskIds: ["2"] } }]);
  }
});

test("the reply shows the entry it saved", async () => {
  const { text } = await reply([["user", ASK]], {}, [
    {
      role: "assistant",
      content: null,
      toolCalls: [{ id: "a", name: ENTRY.name, arguments: JSON.stringify(ENTRY.args) }],
    },
    {
      role: "tool",
      toolCallId: "a",
      content: JSON.stringify({ ok: true, summary: "Saved to your journal." }),
    },
  ]);
  assert.match(text, /^Saved to your journal: “I've been reading dostoyevsky\.”/);
});

test("notes and entries are saved however they are asked for", async () => {
  const day = { title: "My day", body: "I've been thinking about my day." };
  for (const text of [
    "create a note about my day",
    "write me a note about my day",
    "create a journal entry and a note about my day",
    "create a journal entry and notes about my day",
    "create journal entry about my day and add it",
    "make a journal entry of my day",
    "generate a journal entry about my day",
    "give me a new jurnal entry about my day",
    "new note about my day",
    "write about my day in my journal",
    "I told you to create a note about my day",
  ]) {
    const { calls } = await reply([["user", text]]);
    assert.deepEqual(calls, [{ name: "add_journal_entry", args: day }], text);
  }
  for (const text of [
    "add a note: I slept well",
    "note that I slept well",
    "take a note I slept well",
  ]) {
    const { calls } = await reply([["user", text]]);
    assert.deepEqual(calls, [{ name: "add_journal_entry", args: { body: "I slept well" } }], text);
  }
});

test("two different contents are two entries, and none gets one question", async () => {
  const two = await reply([
    ["user", "create a journal entry about my day and a note saying I slept well"],
  ]);
  assert.deepEqual(
    two.calls.map((item) => item.args.body),
    ["I've been thinking about my day.", "I slept well"],
  );
  const none = await reply([["user", "create a journal entry and notes"]]);
  assert.equal(none.text, "Happy to. What should the entry be about?");
  assert.deepEqual(none.calls, []);
});

test("work that involves notes is still a task", async () => {
  for (const text of ["add notes to my slides", "add buy notebooks", "add take notes in class"]) {
    assert.equal((await reply([["user", text]])).calls[0]?.name, "create_task", text);
  }
  const { calls } = await reply([["user", "journal I read my notes and slept"]]);
  assert.deepEqual(calls[0]?.args, { body: "I read my notes and slept" });
});

/* ----- Requests to write, in the words people really use ----- */

const GIRLFRIEND = {
  title: "My girlfriend",
  body: "I've been thinking about my girlfriend.",
};

test("a request to write is an entry, never a task or an offer", async () => {
  for (const text of [
    "write a journal about my girlfriend",
    "I need to write a journal about my girlfriend",
    "I have to write a journal about my girlfriend",
    "I wanna write a journal about my girlfriend",
    "I'd love to journal about my girlfriend",
    "write a journal for my girlfriend",
    "write a long journal about my girlfriend",
    "write a journal page about my girlfriend",
    "write about my girlfriend",
    "can you write something about my girlfriend?",
  ]) {
    const { calls } = await reply([["user", text]]);
    assert.deepEqual(calls, [{ name: "add_journal_entry", args: GIRLFRIEND }], text);
    assert.equal(asksForEntry(text), true, text);
  }
});

test("things to do later stay tasks, even when they are about writing", async () => {
  for (const text of [
    "remind me to write a journal about my girlfriend",
    "add a task to write a journal about my girlfriend",
  ]) {
    assert.equal((await reply([["user", text]])).calls[0]?.name, "create_task", text);
    assert.equal(asksForEntry(text), false, text);
  }
  for (const text of [
    "I need to write a report",
    "I need to write about climate change for school",
    "I have to write a note to my boss",
    "I have notes",
    "I need to take notes in class",
    "write an email to Sam",
  ]) {
    assert.equal(asksForEntry(text), false, text);
    assert.notEqual((await reply([["user", text]])).calls[0]?.name, "add_journal_entry", text);
  }
});

test("the answer to the question joins the entry that was just saved", async () => {
  const saved = "Saved to your journal: “I've been thinking about my girlfriend.” " + JOURNAL_MORE;
  const before: Line[] = [
    ["user", "write a journal about my girlfriend"],
    ["assistant", saved],
  ];
  const open = { savedEntry: "My girlfriend" };
  const answer = await reply([...before, ["user", "she made me dinner  and i was so happy"]], open);
  assert.deepEqual(answer.calls, [
    { name: "add_to_journal_entry", args: { text: "She made me dinner and I was so happy." } },
  ]);
  assert.deepEqual((await reply([...before, ["user", "no thanks"]], open)).calls, []);
  assert.deepEqual((await reply([...before, ["user", "what should I do today?"]], open)).calls, []);
  const task = await reply([...before, ["user", "remind me to call her"]], open);
  assert.equal(task.calls[0]?.name, "create_task");
});

test("tidying by rule changes marks and capitals, never words", () => {
  assert.equal(
    tidied("today was long .  i called mum\n\n\nthen i slept , finally"),
    "Today was long. I called mum.\n\nThen I slept, finally.",
  );
  assert.equal(tidied("- milk\n- eggs"), "- milk\n- eggs");
  assert.equal(tidied("Did it work?"), "Did it work?");
});
