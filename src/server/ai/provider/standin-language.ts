import { isNo, isYes, plain, short } from "../../../shared/answers";
import { ENTRY_TITLE_MAX_LENGTH, TITLE_MAX_LENGTH } from "../../../shared/tuning";

/**
 * How the stand-in reads plain sentences. Pure functions, no model and no data access, so
 * they can be tested alone. The real providers get the same behaviour from `chatSystemPrompt`.
 * The chat also uses `asksForEntry` with them, so that a request to write is never left to the
 * model's judgement. Contract: docs/contracts/ai.md, "Chat" and "Stand-in mode".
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
const DAY_LAST = /\s+(?:(?:for|to|on)\s+)?(today|tomorrow)$/i;
/** "no, …" answers what came before. It is never the start of a new plan. */
const REFUSAL = /^(?:no|nope|nah)\b/i;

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
  if (isYes(text) || isNo(text) || REFUSAL.test(text) || smallTalk(text)) return null;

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

/* ----- Requests: said plainly enough to carry out at once ----- */

/** Openings that point back at the last exchange: "no, …", "actually …", "I meant …". */
const CORRECTION =
  /^(?:(?:hey|hi|so|also|and|now|no|nope|nah|yes|yeah|ok|okay|actually|sorry|wait|i (?:meant|mean|said)|not (?:as |into )?an? task)\b[\s,.:;-]*)+/i;
const WISH =
  /^(?:(?:i (?:really |just )?want(?:ed)?|i(?:'d| would) (?:like|love)|let's|let me)(?: you)?(?: to)?|i (?:really |just )?(?:(?:need|have|got) to|wanna|gotta)|i've got to|i (?:need|told|asked) you to|help me(?: to)?)\s+/i;

/** The request inside a message, without a correcting, polite or wishing opening. */
export function requestIn(message: string): string {
  const said = withoutPoliteness(plain(message)).replace(CORRECTION, "").replace(WISH, "");
  return withoutPoliteness(said);
}

/** `about`: write it for them. `text`: keep their words. `earlier`: they mean what they said before. */
export type JournalRequest =
  { kind: "about" | "text"; content: string } | { kind: "earlier" } | { kind: "empty" };

const VERB =
  "(?:write|add|make|create|save|log|record|start|draft|put|keep|note|take|jot|generate|compose|give|do)";
const THAT = "(?:it|this|that|them|those)";
/** Notes are journal entries too. Common misspellings of "journal" count. */
const JOURNAL = "(?:(?:j[ou]+r?n[ae]l|diary)(?: entry| entries| notes?| pages?)?|notes?)";
const ARTICLES =
  "(?:(?:an?|the|my|another|new|short|quick|little|small|long|longer|full|nice|sweet|detailed|personal|private|some|few|two|three) )*";
const JOURNAL_AGAIN = new RegExp(
  `^(?:(?:${VERB}|turn) ${THAT} )?(?:down )?(?:(?:in|into|to|as|for) )?${ARTICLES}${JOURNAL}(?: instead)?$`,
  "i",
);
const JOURNAL_NEW = new RegExp(
  `^${VERB} (?:me |us )?(?:up |down )?${ARTICLES}(${JOURNAL})(?: for me| for today)?(?![\\w-])([\\s\\S]*)$`,
  "i",
);
const JOURNAL_INTO = new RegExp(
  `^${VERB} (?:down )?(?:in|into|to) ${ARTICLES}${JOURNAL}(?![\\w-])([\\s\\S]*)$`,
  "i",
);
const JOURNAL_LAST = new RegExp(
  `^${VERB} (?:down )?([\\s\\S]+?) (?:in|into|to|as) ${ARTICLES}${JOURNAL}$`,
  "i",
);
const TASK_AGAIN = new RegExp(
  `^(?:(?:${VERB}|turn) ${THAT} )?(?:(?:in|into|to|as|on|for) )?${ARTICLES}(?:tasks?|to-?dos?|(?:task |to-?do )?list)(?: instead)?$`,
  "i",
);

/** "write about …" with no mention of the journal. "I need to write about …" stays a plan. */
const WRITE_ABOUT =
  /^(?:write|jot down)(?: me)?(?: (?:something|a bit|a little|a few (?:words|lines)|a line|a paragraph))? about\s+([\s\S]+)$/i;
const DUTY = /\b(?:need|have|got|gotta|must|should)\b[\s\S]{0,12}\bwrite\b/i;

/** "a note about …" and "note that …": no verb is needed when the content is announced. */
const JOURNAL_BARE = new RegExp(
  `^(?:(?:an?|another|new|short|quick|little) )*${JOURNAL}(?![\\w-])(\\s+(?:about|saying|that)\\s[\\s\\S]+|\\s*:[\\s\\S]+)$`,
  "i",
);
/** Between two things to save: "a journal entry AND a note about …". */
const JOURNAL_AND = new RegExp(
  `(?:\\s*,\\s*(?:and\\s+)?|\\s+(?:and|then|plus)\\s+)(?:also\\s+)?(?=(?:${VERB} )?${ARTICLES}${JOURNAL}(?:$|\\s*:|\\s+(?:about|on|of|saying|that)\\s))`,
  "i",
);

/** What follows "a journal entry": "about …", "saying …", ": …", or null when it is neither. */
function journalContent(rest: string): JournalRequest | null {
  const text = rest.trim();
  if (text === "") return { kind: "empty" };
  const about = text.match(/^(?:about|on|of|regarding|called|titled)\s+([\s\S]+)$/i);
  if (about) return { kind: "about", content: about[1]! };
  const words = text.match(/^(?:(?:saying|that says|that)\s+|[:,-]\s*)([\s\S]+)$/i);
  return words ? { kind: "text", content: words[1]! } : null;
}

/** A request to write in the journal, however it is put, or null when it is not one. */
export function journalRequest(message: string): JournalRequest | null {
  const text = requestIn(message)
    .replace(/[\s.!?]+$/, "")
    .replace(/\s+and (?:add|save|keep) it$/i, "");
  if (JOURNAL_AGAIN.test(text)) return { kind: "earlier" };

  let match = text.match(JOURNAL_NEW);
  if (match) {
    const found = journalContent(match[2]!);
    if (found) return found;
    // "add journal to my bag" and "make notes for class" are tasks; "take a note I ran 5k" is not.
    const rest = match[2]!.trim();
    const entry = /^(?:j|diary)/i.test(match[1]!);
    const purpose = rest.match(/^for\s+([\s\S]+)$/i);
    if (entry && purpose) return { kind: "about", content: purpose[1]! };
    const elsewhere = /^(?:to|for|in|into|at|from|with|and|before|after|during)\b/i.test(rest);
    if (!elsewhere && (entry || /^note/i.test(match[1]!))) return { kind: "text", content: rest };
  }
  if ((match = text.match(JOURNAL_INTO))) {
    const found = journalContent(match[1]!);
    if (found) return found.kind === "empty" ? { kind: "earlier" } : found;
  }
  if ((match = text.match(JOURNAL_LAST))) {
    const about = match[1]!.match(/^about\s+([\s\S]+)$/i);
    return about ? { kind: "about", content: about[1]! } : { kind: "text", content: match[1]! };
  }
  if ((match = text.match(JOURNAL_BARE))) return journalContent(match[1]!);
  if ((match = text.match(/^(?:journal|diary)(?: entry)?\s+(about\s[\s\S]+)$/i))) {
    return journalContent(match[1]!);
  }
  if ((match = text.match(WRITE_ABOUT)) && !DUTY.test(plain(message))) {
    return { kind: "about", content: match[1]! };
  }
  // The person's own words are kept exactly, including how they end.
  if ((match = requestIn(message).match(/^journal\s+([\s\S]+)$/i))) {
    return { kind: "text", content: match[1]! };
  }
  return null;
}

/**
 * Every entry one message asks for. "A journal entry and a note about X" is one entry about X,
 * since notes live in the journal. Two different contents are two entries.
 */
export function journalRequests(message: string): JournalRequest[] {
  const parts = requestIn(message).split(JOURNAL_AND);
  if (parts.length > 1) {
    const found = parts.map(
      (part, index) => journalRequest(part) ?? (index > 0 ? journalRequest(`add ${part}`) : null),
    );
    if (found.every((request) => request !== null)) {
      const withContent = found.filter(
        (request) => request.kind === "about" || request.kind === "text",
      );
      return withContent.length > 0 ? withContent : [{ kind: "empty" }];
    }
  }
  const only = journalRequest(message);
  return only ? [only] : [];
}

/** Whether a message asks for an entry with something to write in it. */
export function asksForEntry(message: string): boolean {
  return journalRequests(message).some((request) => request.kind !== "empty");
}

export interface JournalDraft {
  title?: string;
  body: string;
}

const NOT_AN_ACTIVITY =
  /^(?:being|having|morning|evening|spring|nothing|something|anything|everything|thing|wedding|building|feeling|meeting|king|string|ring)\b/i;

/**
 * The entry for a request. It says only what the person said: a script must not make up what
 * they thought or felt.
 */
export function journalDraft(request: { kind: "about" | "text"; content: string }): JournalDraft {
  const content = request.content.trim();
  if (request.kind === "text") return { body: content };

  const topic = content.replace(/^(?:me|myself)\s+(?=\w+ing\b)/i, "").replace(/[\s.!?]+$/, "");
  let body: string;
  if (/^\w{2,}ing\b/i.test(topic) && !NOT_AN_ACTIVITY.test(topic)) {
    const activity = topic.charAt(0).toLowerCase() + topic.slice(1);
    const pastDay = /\b(?:yesterday|today|tonight|last|this (?:morning|afternoon|evening))\b/i;
    body = `${pastDay.test(topic) ? "I was" : "I've been"} ${activity}.`;
  } else if (/^i(?:'\w+)?\s/i.test(topic)) {
    body = `${sentenceCase(topic)}.`;
  } else {
    body = `I've been thinking about ${topic}.`;
  }
  const title = sentenceCase(topic);
  return title.length <= ENTRY_TITLE_MAX_LENGTH && !title.includes("\n")
    ? { title, body }
    : { body };
}

/** "make that a task": they mean what they said before. */
export function wantsTaskInstead(message: string): boolean {
  return TASK_AGAIN.test(requestIn(message).replace(/[\s.!?]+$/, ""));
}

/** The latest thing the person said that has content of its own, for "make that a …". */
export function earlierSubject(
  history: ChatLine[],
): { kind: "about" | "text"; content: string } | null {
  for (const line of [...history].reverse()) {
    if (line.role !== "user") continue;
    const text = plain(line.content);
    if (text === "" || isYes(text) || isNo(text) || smallTalk(text)) continue;
    if (wantsTaskInstead(text)) continue;
    const journal = journalRequests(text)[0];
    if (journal?.kind === "about" || journal?.kind === "text") return journal;
    if (journal || REFUSAL.test(text)) continue;
    return { kind: "text", content: taskRequest(text)?.title ?? text };
  }
  return null;
}

/** A direct request for one task: "add …", "remind me to …", "put … on my list". */
export function taskRequest(message: string): PlannedTask | null {
  const text = requestIn(message);
  const match =
    text.match(/^(?:remind me (?:to|about)|don't let me forget(?: to)?)\s+(.+)$/i) ??
    text.match(
      /^(?:add|create|make|set)(?: me)? (?:(?:an?|another|new) )*(?:task|to-?do|reminder)(?:\s+(?:to|for|called|about)\b|:)?\s+(.+)$/i,
    ) ??
    text.match(/^(?:add|put) (.+?) (?:to|on|in) my (?:tasks?|(?:task |to-?do )?list|to-?dos?)$/i) ??
    text.match(/^add (.+)$/i);
  if (!match) return null;
  const said = match[1]!.trim();
  const day = said.match(DAY_LAST);
  return {
    title: said.replace(DAY_LAST, ""),
    day: day ? (day[1]!.toLowerCase() as "today" | "tomorrow") : null,
  };
}

/* ----- Offers: a next step the person did not ask for ----- */

export type Offer =
  | { kind: "tasks"; planned: PlannedTask[] }
  | { kind: "journal"; body: string }
  | { kind: "today"; title: string };

function journalOffer(text: string): string {
  return `${quoted(text)} sounds worth keeping. Want me to save it to your journal?`;
}

function todayOffer(title: string): string {
  return `Want me to put “${title}” on Today?`;
}

/** The offer an assistant line made, read back from the exchange itself. */
function offerIn(asked: string, reply: string): Offer | null {
  const today = reply.match(/Want me to put “(.+)” on Today\?$/);
  if (today) return { kind: "today", title: today[1]! };
  const text = withoutPoliteness(plain(asked));
  if (reply === journalOffer(text)) return { kind: "journal", body: text };
  const planned = plannedTasks(text);
  return planned && offerText(planned) === reply ? { kind: "tasks", planned } : null;
}

/**
 * The latest offer in the thread that has not been answered. It is read back from the
 * exchange, and only when the reply was exactly that offer.
 */
export function openOffer(history: ChatLine[]): { offer: Offer; justMade: boolean } | null {
  let offer: Offer | null = null;
  let justMade = false;
  history.forEach((line, index) => {
    if (line.role === "user") {
      if (isYes(line.content) || REFUSAL.test(plain(line.content)) || isNo(line.content)) {
        offer = null;
      }
      return;
    }
    const before = history[index - 1];
    const made = before?.role === "user" ? offerIn(before.content, line.content) : null;
    if (made) {
      offer = made;
      justMade = index === history.length - 1;
    }
  });
  return offer ? { offer, justMade } : null;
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

export function quoted(text: string): string {
  const line = text.replace(/\s+/g, " ").replace(/[.!?]+$/, "");
  return `“${line.length <= 60 ? line : `${line.slice(0, 59).trimEnd()}…`}”`;
}

const WHAT_NEXT =
  /^(?:what (?:should|can|could|do) i (?:do|start|work on|begin|focus on)|what(?:'s| is) next|where (?:should|do) i (?:start|begin)|help me (?:start|focus|choose|pick|decide))\b/i;

/**
 * The reply when there is nothing to carry out. It starts from what the person wrote and, where
 * it can, ends in one concrete offer. `nextTask` is an open task that would be a fair start.
 */
export function gentleReply(message: string, nextTask?: string): string {
  const text = plain(message);
  const chat = smallTalk(text);
  if (chat) return chat;
  if (FEELING.test(text)) {
    return nextTask
      ? `That sounds like a lot to carry. One thing is enough for now. ${todayOffer(nextTask)}`
      : "That sounds like a lot to carry. What is one small thing you'd like to get out of the way?";
  }
  if (WHAT_NEXT.test(text)) {
    return nextTask
      ? `“${nextTask}” looks like a good place to start. ${todayOffer(nextTask)}`
      : "Your list is clear. What is one thing you'd like to get done?";
  }
  if (QUESTION.test(text)) {
    return `I can't answer ${quoted(text)} in this test workspace. Is there something you'd like to get done around it?`;
  }
  return journalOffer(text);
}

export const JOURNAL_QUESTION = "Happy to. What should the entry be about?";
/** Ends the reply to a saved entry. The next message then belongs to that entry. */
export const JOURNAL_MORE = "What would you like to add to it?";
export const TASK_QUESTION = "Happy to. What should the task be?";
export const NOT_THAT = "Okay, not that. Should it be a task or a journal entry?";

/** An answer to JOURNAL_QUESTION: a topic to write about, or the words to keep. */
export function journalAnswer(message: string): { kind: "about" | "text"; content: string } {
  const text = plain(message);
  const topic = text.replace(/^about\s+/i, "");
  const isTopic = topic !== text || /^(?:(?:me|myself)\s+)?\w+ing\b/i.test(text);
  return { kind: isTopic ? "about" : "text", content: topic };
}

/** What the person says after JOURNAL_MORE, or null when it is a question and not an answer. */
export function journalAddition(message: string, history: ChatLine[]): string | null {
  const before = history.at(-1);
  if (before?.role !== "assistant" || !before.content.endsWith(JOURNAL_MORE)) return null;
  const text = plain(message);
  return QUESTION.test(text) || REFUSAL.test(text) ? null : tidied(text);
}

/**
 * A light tidy by rule: capitals, "I", spaces and a closing mark, paragraph by paragraph. The
 * words stay as they are.
 */
export function tidied(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .map((paragraph) =>
      paragraph
        .split("\n")
        .map((line) => {
          const words = line
            .replace(/[ \t]+/g, " ")
            .replace(/ +([,.!?;:])/g, "$1")
            .trim()
            .replace(/\bi(?=\b(?!\.))/g, "I")
            .replace(/(^|[.!?]\s+)(\p{Ll})/gu, (_, before: string, letter: string) => {
              return before + letter.toUpperCase();
            });
          return /[\p{L}\p{N}]$/u.test(words) && !/^[-*•]/.test(words) ? `${words}.` : words;
        })
        .filter((line) => line !== "")
        .join("\n"),
    )
    .filter((paragraph) => paragraph !== "")
    .join("\n\n");
}

/** "no, …" straight after a question, when the rest could not be understood. */
export function refusesQuestion(message: string, history: ChatLine[]): boolean {
  const before = history.at(-1);
  return REFUSAL.test(plain(message)) && before?.role === "assistant" && /\?$/.test(before.content);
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
