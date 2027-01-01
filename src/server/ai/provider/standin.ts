import "server-only";
import { isNo, isYes } from "@/shared/answers";
import { newToolCallId } from "./openai-compatible";
import {
  earlierSubject,
  gentleReply,
  JOURNAL_MORE,
  JOURNAL_QUESTION,
  journalAddition,
  journalAnswer,
  journalDraft,
  journalRequests,
  NOT_THAT,
  NOTHING_OFFERED,
  OFFER_DECLINED,
  offerText,
  openOffer,
  plannedTasks,
  quoted,
  refusesQuestion,
  requestIn,
  TASK_QUESTION,
  taskRequest,
  tidied,
  waitingText,
  wantsTaskInstead,
  withoutPoliteness,
  type ChatLine,
  type JournalDraft,
  type PlannedTask,
} from "./standin-language";
import {
  AiProviderError,
  type ChatProvider,
  type NeutralMessage,
  type ProviderEvent,
  type ProviderRequest,
  type ToolCall,
} from "./types";

/**
 * STAND-IN MODE: a deterministic stand-in for the provider. It returns scripted replies
 * and tool calls, runs through the SAME tool layer as a real model (so tiers, the action
 * log and undo are really exercised), and spends no quota. Environment-controlled
 * (AI_PROVIDER=standin) and refused in production by src/server/env.ts.
 *
 * The trigger phrases and their outputs are documented in docs/contracts/ai.md,
 * "Stand-in mode". Change both together.
 *
 * It reads the person's context from the system message that starts with CONTEXT_JSON:
 * (built by src/services/ai/context.ts), which is how it finds task ids.
 */

interface StandinContext {
  today?: string;
  tasks?: {
    id: string;
    title: string;
    status: string;
    dueDate?: string | null;
    priority?: string;
  }[];
  candidates?: { id: string; title: string }[];
  reason?: string;
  waiting?: string[];
  savedEntry?: string;
}

function readContext(messages: NeutralMessage[]): StandinContext {
  const system = messages.find(
    (message) => message.role === "system" && message.content.startsWith("CONTEXT_JSON:"),
  );
  if (!system || system.role !== "system") return {};
  try {
    return JSON.parse(system.content.slice("CONTEXT_JSON:".length).split("\n")[0] ?? "{}");
  } catch {
    return {};
  }
}

function lastUserText(messages: NeutralMessage[]): string {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message?.role === "user") return message.content.trim();
  }
  return "";
}

function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function call(name: string, args: Record<string, unknown>): ToolCall {
  return { id: newToolCallId(), name, arguments: JSON.stringify(args) };
}

function openTasks(context: StandinContext) {
  return (context.tasks ?? []).filter((task) => task.status !== "completed");
}

function findTask(context: StandinContext, phrase: string) {
  const wanted = phrase.toLowerCase();
  return (context.tasks ?? []).find((task) => task.title.toLowerCase().includes(wanted));
}

/** The open task to suggest first: the earliest date, then the highest priority. */
function nextTask(context: StandinContext): string | undefined {
  const rank = (priority?: string) => (priority === "high" ? 0 : priority === "low" ? 2 : 1);
  return openTasks(context).sort(
    (a, b) =>
      (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999") ||
      rank(a.priority) - rank(b.priority),
  )[0]?.title;
}

/** Shows the entry that was saved, so the person can read it without leaving the chat. */
function journalSummary(messages: NeutralMessage[], toolCallId: string): string | null {
  const made = messages
    .flatMap((message) => (message.role === "assistant" ? (message.toolCalls ?? []) : []))
    .find((item) => item.id === toolCallId);
  if (made?.name !== "add_journal_entry") return null;
  const { title, body } = JSON.parse(made.arguments) as JournalDraft;
  if (!title) return `Saved ${quoted(body)} to your journal.`;
  return `Saved to your journal: “${body}” ${JOURNAL_MORE}`;
}

/** What the tools reported since the model's last turn, as one plain reply. */
function toolSummary(messages: NeutralMessage[]): string {
  const said: string[] = [];
  let held = 0;
  for (const message of messages.slice(
    messages.findLastIndex((item) => item.role !== "tool") + 1,
  )) {
    try {
      const result = JSON.parse(message.content ?? "") as {
        ok?: boolean;
        status?: string;
        summary?: string;
        error?: string;
      };
      if (result.status === "waiting_for_confirmation") held += 1;
      else
        said.push(
          result.ok
            ? (message.role === "tool" && journalSummary(messages, message.toolCallId)) ||
                (result.summary ?? "Done.")
            : (result.error ?? "I couldn't do that."),
        );
    } catch {
      said.push("Done.");
    }
  }
  if (held > 0) {
    said.push(
      `Nothing has changed yet. Choose “Yes, do it” on the ${held === 1 ? "card" : "cards"} below to go ahead.`,
    );
  }
  return said.join(" ");
}

/** Everything said before the latest message, as plain lines. */
function earlierLines(messages: NeutralMessage[]): ChatLine[] {
  const lines = messages.flatMap((message): ChatLine[] =>
    message.role === "user" || (message.role === "assistant" && message.content)
      ? [{ role: message.role, content: message.content ?? "" }]
      : [],
  );
  return lines.slice(
    0,
    lines.findLastIndex((line) => line.role === "user"),
  );
}

/** The scripted reply for one chat turn, as events. */
function chatEvents(messages: NeutralMessage[]): ProviderEvent[] {
  const last = messages[messages.length - 1];
  if (last?.role === "tool") {
    return [
      { type: "text", text: toolSummary(messages) },
      { type: "finish", reason: "stop" },
    ];
  }

  const context = readContext(messages);
  const said = withoutPoliteness(lastUserText(messages));
  const text = requestIn(said);
  const earlier = earlierLines(messages);
  const lower = text.toLowerCase();

  if (lower === "error") throw new AiProviderError("unavailable");
  if (lower === "rest") throw new AiProviderError("rate_limited");

  const toolReply = (tool: ToolCall): ProviderEvent[] => [
    { type: "tool_call", call: tool },
    { type: "finish", reason: "tool_calls" },
  ];
  const textReply = (reply: string): ProviderEvent[] => [
    { type: "text", text: reply },
    { type: "finish", reason: "stop" },
  ];

  const dateOf = (task: PlannedTask) =>
    task.day && context.today ? addDays(context.today, task.day === "tomorrow" ? 1 : 0) : null;
  const addAll = (planned: PlannedTask[]): ProviderEvent[] => [
    ...planned.map((task): ProviderEvent => ({
      type: "tool_call",
      call: call("create_task", { title: task.title, dueDate: dateOf(task) }),
    })),
    { type: "finish", reason: "tool_calls" },
  ];
  const saveEntries = (drafts: JournalDraft[]): ProviderEvent[] => [
    ...drafts.map((draft): ProviderEvent => ({
      type: "tool_call",
      call: call("add_journal_entry", { ...draft }),
    })),
    { type: "finish", reason: "tool_calls" },
  ];

  // A short answer refers to the latest thing on the table: an offer just made, then a change
  // held on a card, then an older offer that was never answered.
  if (isYes(said) || isNo(said)) {
    const open = openOffer(earlier);
    const waiting = context.waiting ?? [];
    const answersCard = waiting.length > 0 && !open?.justMade;
    if (isNo(said)) {
      return textReply(
        answersCard ? "Okay. Choose “No, leave it” on the card below to clear it." : OFFER_DECLINED,
      );
    }
    if (answersCard) return textReply(waitingText(waiting));
    if (!open) return textReply(NOTHING_OFFERED);
    const { offer } = open;
    if (offer.kind === "tasks") return addAll(offer.planned);
    if (offer.kind === "journal") return saveEntries([{ body: offer.body }]);
    const task = openTasks(context).find((item) => item.title === offer.title);
    if (!task) return textReply("I couldn't find that task.");
    return toolReply(call("move_to_today", { taskIds: [task.id] }));
  }

  // The journal comes first: "add a journal entry about …" is not a task.
  const journal = journalRequests(said);
  if (journal.length > 0) {
    const drafts = journal.flatMap((request) => {
      if (request.kind === "empty") return [];
      const subject = request.kind === "earlier" ? earlierSubject(earlier) : request;
      return subject ? [journalDraft(subject)] : [];
    });
    return drafts.length > 0 ? saveEntries(drafts) : textReply(JOURNAL_QUESTION);
  }
  if (wantsTaskInstead(said)) {
    const subject = earlierSubject(earlier);
    if (!subject) return textReply(TASK_QUESTION);
    const title = journalDraft(subject).title ?? subject.content;
    return addAll(plannedTasks(subject.content) ?? [{ title, day: null }]);
  }

  let match: RegExpMatchArray | null;
  const wanted = taskRequest(said);
  if (wanted) {
    const dueDate = dateOf(wanted);
    return toolReply(call("create_task", { title: wanted.title, ...(dueDate ? { dueDate } : {}) }));
  }
  if ((match = text.match(/^complete (.+)$/i))) {
    const task = findTask(context, match[1] ?? "");
    if (!task) return textReply("I couldn't find that task.");
    return toolReply(call("complete_task", { taskId: task.id }));
  }
  if ((match = text.match(/^delete (.+)$/i))) {
    const task = findTask(context, match[1] ?? "");
    if (!task) return textReply("I couldn't find that task.");
    return toolReply(call("delete_task", { taskId: task.id }));
  }
  if (/^bulk complete$/i.test(text)) {
    const ids = openTasks(context)
      .map((task) => task.id)
      .slice(0, 50);
    if (ids.length === 0) return textReply("There is nothing open to complete.");
    return toolReply(call("bulk_complete_tasks", { taskIds: ids }));
  }
  if (/^plan (all|my day|today)$/i.test(text)) {
    const count = /all/i.test(text) ? 4 : 2;
    const ids = openTasks(context)
      .map((task) => task.id)
      .slice(0, count);
    if (ids.length === 0) return textReply("There is nothing open to plan.");
    return toolReply(call("move_to_today", { taskIds: ids }));
  }
  if ((match = text.match(/^break down (.+)$/i))) {
    const task = findTask(context, match[1] ?? "");
    if (!task) return textReply("I couldn't find that task.");
    return toolReply(
      call("break_down_task", {
        taskId: task.id,
        steps: ["Gather what you need", "Do the first small part", "Check it off"],
      }),
    );
  }
  if ((match = text.match(/^remember (.+)$/i))) {
    return toolReply(call("propose_profile_item", { text: match[1] }));
  }
  if (earlier.at(-1)?.role === "assistant" && earlier.at(-1)?.content === JOURNAL_QUESTION) {
    return saveEntries([journalDraft(journalAnswer(said))]);
  }
  const addition = context.savedEntry === undefined ? null : journalAddition(said, earlier);
  if (addition) return toolReply(call("add_to_journal_entry", { text: addition }));
  if (refusesQuestion(said, earlier)) return textReply(NOT_THAT);
  const planned = plannedTasks(said);
  return textReply(planned ? offerText(planned) : gentleReply(said, nextTask(context)));
}

/** The scripted JSON reply for a feature call, or null for purposes handled as text. */
function jsonReply(purpose: ProviderRequest["purpose"], messages: NeutralMessage[]): unknown {
  const context = readContext(messages);
  const text = lastUserText(messages);
  const today = context.today ?? "2026-01-01";
  switch (purpose) {
    case "capture":
      return {
        title: text,
        dueDate: /tomorrow/i.test(text) ? addDays(today, 1) : null,
        dueTime: null,
        projectName: null,
        priority: "normal",
      };
    case "breakdown":
      return { steps: ["Gather what you need", "Do the first small part", "Check it off"] };
    case "today":
      return {
        items: (context.candidates ?? []).slice(0, 3).map((task) => ({
          taskId: task.id,
          reason: "It fits how you want to work today.",
        })),
      };
    case "fresh_look":
      return {
        options: [
          { kind: "reschedule", dueDate: addDays(today, 1), label: "Move it to tomorrow" },
          {
            kind: "simplify",
            title: (context.tasks?.[0]?.title ?? "Start small").split(" ").slice(0, 3).join(" "),
            label: "Make the title smaller",
          },
          { kind: "breakdown", label: "Break it into small steps" },
        ],
      };
    case "profile":
      return { items: ["Works best in the mornings"] };
    case "wording":
      return {
        text: `A gentle nudge: “${context.candidates?.[0]?.title ?? "a task"}”. ${context.reason ?? ""}`.trim(),
      };
    case "reflection":
      return { text: "What is one thing that went well today, even a small one?" };
    case "tidy":
      return { text: tidied(text) };
    default:
      return null;
  }
}

export function standinProvider(): ChatProvider {
  return {
    name: "standin",
    async *stream(request: ProviderRequest) {
      let events: ProviderEvent[];
      if (request.purpose === "chat") {
        events = chatEvents(request.messages);
      } else {
        const reply = jsonReply(request.purpose, request.messages);
        events = [
          { type: "text", text: JSON.stringify(reply) },
          { type: "finish", reason: "stop" },
        ];
      }
      const outputChars = events
        .map((event) => (event.type === "text" ? event.text.length : 0))
        .reduce((sum, value) => sum + value, 0);
      const inputChars = request.messages.reduce(
        (sum, message) =>
          sum + ("content" in message && message.content ? message.content.length : 0),
        0,
      );
      for (const event of events) yield event;
      yield {
        type: "usage",
        inputTokens: Math.ceil(inputChars / 4),
        outputTokens: Math.ceil(outputChars / 4),
      };
    },
  };
}
