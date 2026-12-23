import { isNo, isYes, plain, short } from "../../../shared/answers";
import { TITLE_MAX_LENGTH } from "../../../shared/tuning";

/**
 * How the stand-in reads plain sentences. Pure functions, no model and no data access, so
 * they can be tested alone. The real providers do not use this file: they get the same
 * behaviour from `chatSystemPrompt`. Contract: docs/contracts/ai.md, "Stand-in mode".
 */

export interface PlannedTask {
  title: string;
  day: "today" | "tomorrow" | null;
}

export interface ChatLine {
  role: "user" | "assistant";
  content: string;
}

const SEQUENCE =
  /[\s,;.]*\b(?:and then|and after that|then|after that|afterwards|followed by)\b[\s,]*/i;
const LIST = /\s*[,;\n]+\s*(?:and\s+)?|\s+and\s+(?=(?:an?|the|my|some)\s)/i;

/** "I have …" is followed by things; "I need to …" is followed by an action. */
const THINGS_LEAD =
  /^(?:i|we)(?:'ve| have)?(?: also)?(?: got)?\s+(?=an?\s|the\s|my\s|some\s)|^(?:i|we)(?:'ve(?: got)?| have(?: got)?| got)\s+(?!to\b|had\b|been\b|no\b|not\b|never\b|done\b|finished\b)/i;
const ACTION_LEAD =
  /^(?:i|we)(?:(?:'ve| have)(?: got)? to|(?:'m| am|'re| are) (?:going|planning) to| need to| want to| plan to| should| must| will|'ll|(?:'d| would) like to)\s+/i;
const DOING_LEAD = /^(?:i'm|i am|we're|we are)\s+/i;
const DAY_FIRST = /^(today|tomorrow)\b[\s,:]*/i;
const DAY_LAST = /\s+(?:for\s+)?(today|tomorrow)$/i;

const FEELING =
  /^(?:i'm|i am|i feel|feeling|i can't|i cannot|everything|it's all|this is)\b.*\b(?:tired|exhausted|overwhelmed|overwhelming|stressed|anxious|worried|stuck|sad|lost|focus|cope|too much)\b|^i have (?:no energy|too much|so much|a headache|had a)\b/i;
const QUESTION =
  /\?$|^(?:what|when|where|who|why|how|which)\b|^(?:can|could|would|should|is|are|do|does|did|will)\s+(?:i|you|we|it|this|that|there)\b/i;

/** Removes "can you", "could you" and "please" from the front of a request. */
export function withoutPoliteness(text: string): string {
  const request = text.replace(/^(?:(?:please|(?:can|could|would|will) you)\s+)+/i, "");
  return request === text ? text : request.replace(/\s*(?:please)?\s*\?+$/i, "");
}

function sentenceCase(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function withoutLead(text: string): string {
  return text.replace(ACTION_LEAD, "").replace(THINGS_LEAD, "").replace(DOING_LEAD, "");
}

/**
 * The tasks in a plain statement, in the order the person said them, or null when it does not
 * read as a plan. A wrong guess is harmless: the person sees an offer, and nothing changes yet.
 */
export function plannedTasks(message: string): PlannedTask[] | null {
  const text = plain(message);
  if (text === "" || QUESTION.test(text) || FEELING.test(text) || /^if\b/i.test(text)) return null;
  if (isYes(text) || isNo(text) || smallTalk(text)) return null;

  let day: PlannedTask["day"] = null;
  const first = text.replace(DAY_FIRST, "");
  const things = THINGS_LEAD.test(first) && !ACTION_LEAD.test(first);
  const steps = text.split(SEQUENCE).filter((step) => step.trim() !== "");
  const hasLead = things || ACTION_LEAD.test(first);
  // Without "I have", "I need to" or "then", only a short phrase reads as something to do.
  if (!hasLead && steps.length < 2) {
    if (text.split(/\s+/).length > 6 || /\b(?:is|was|are|were|i)\b/i.test(text)) return null;
  }

  // "I have a call, lunch and a review" is a list. "I need to buy milk, eggs and bread" is not.
  const parts = things ? steps.flatMap((step) => step.split(LIST)) : steps;
  const planned: PlannedTask[] = [];
  for (const part of parts) {
    let title = part.trim().replace(/[.!,;:\s]+$/, "");
    const said = title.match(DAY_FIRST) ?? title.match(DAY_LAST);
    if (said) day = said[1]!.toLowerCase() as "today" | "tomorrow";
    title = withoutLead(title.replace(DAY_FIRST, "").replace(DAY_LAST, ""))
      .replace(/^(?:an?|some)\s+/i, "")
      .trim();
    if (title === "") continue;
    if (title.length > TITLE_MAX_LENGTH) return null;
    planned.push({ title: sentenceCase(title), day });
  }
  return planned.length > 0 ? planned : null;
}

/** The offer, in words. It is also how a later "do it" recognises its own earlier offer. */
export function offerText(planned: PlannedTask[]): string {
  const day = planned[0]?.day;
  const sameDay = planned.every((task) => task.day === day);
  const when = (value: PlannedTask["day"] | undefined) => (value ? ` for ${value}` : "");
  const names = planned.map((task) => `“${task.title}”${sameDay ? "" : when(task.day)}`);
  const all = sameDay ? when(day) : "";
  if (names.length === 1) return `Want me to add ${names[0]}${all}?`;
  const amount = names.length === 2 ? "both" : `all ${names.length}`;
  return `${names.slice(0, -1).join(", ")}, then ${names.at(-1)}. Want me to add ${amount}${all}, in that order?`;
}

/**
 * The latest offer in the thread that has not been answered. It is read back from the
 * person's own sentence, and only when the reply after it was exactly that offer.
 */
export function openOffer(
  history: ChatLine[],
): { planned: PlannedTask[]; justMade: boolean } | null {
  let planned: PlannedTask[] | null = null;
  let justMade = false;
  history.forEach((line, index) => {
    if (line.role === "user") {
      if (isYes(line.content) || isNo(line.content)) planned = null;
      return;
    }
    const before = history[index - 1];
    const heard = before?.role === "user" ? plannedTasks(before.content) : null;
    if (heard && offerText(heard) === line.content) {
      planned = heard;
      justMade = index === history.length - 1;
    }
  });
  return planned ? { planned, justMade } : null;
}

function smallTalk(text: string): string | null {
  const said = short(text);
  if (/^(?:hi|hello|hey|good (?:morning|afternoon|evening))(?: there| flowzone)?$/.test(said)) {
    return "Hello. What's on your mind today?";
  }
  if (/^(?:thanks|thank you|thx|cheers|great|perfect|nice)(?: so much| a lot)?$/.test(said)) {
    return "You're welcome. I'm here when you need the next thing.";
  }
  return null;
}

function quoted(text: string): string {
  const line = text.replace(/\s+/g, " ").replace(/[.!?]+$/, "");
  return `“${line.length <= 60 ? line : `${line.slice(0, 59).trimEnd()}…`}”`;
}

/** The reply to anything the stand-in cannot act on. It starts from what the person wrote. */
export function gentleReply(message: string): string {
  const text = plain(message);
  const chat = smallTalk(text);
  if (chat) return chat;
  if (FEELING.test(text)) {
    return "That sounds like a lot to carry. What is one small thing you'd like to get out of the way?";
  }
  if (QUESTION.test(text)) {
    return `I can't answer ${quoted(text)} in this test workspace. Is there something you'd like to get done around it?`;
  }
  return `You mentioned ${quoted(text)}. Is there a part of that you'd like to turn into a task?`;
}

export const NOTHING_OFFERED = "Happy to. What would you like me to add or plan?";
export const OFFER_DECLINED = "Okay, I'll leave it. Nothing was changed.";

/** Held changes need a tap on their card, so a typed yes only points to it. */
export function waitingText(waiting: string[]): string {
  const only = waiting.length === 1 ? waiting[0] : undefined;
  return only
    ? `“${only}” needs a tap, so I can't do it from a message. Choose “Yes, do it” on the card below.`
    : "Those changes need a tap, so I can't do them from a message. Choose “Yes, do it” on the cards below.";
}
