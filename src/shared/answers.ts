/**
 * Recognises a bare yes or no in chat. Pure, and shared: the stand-in uses it to answer, and
 * the assistant panel uses it to bring a waiting card into view. It never confirms anything.
 */

const YES_OPENERS = /^(?:(?:yes|yeah|yep|yup|sure|ok|okay|alright|please)\b\s*)+/;
const YES_REQUESTS =
  /^(?:(?:just )?(?:do|add|plan) (?:it|that|this|them|those|these|both|all|all of them|both of them)|go ahead|go for it|go on|sounds good|let's do it|do so)$/;
const NO =
  /^(?:no|nope|nah|not now|not yet|leave it|leave them|never ?mind|cancel|cancel (?:it|that)|don't|skip (?:it|that|them)|no leave it)$/;

export function plain(text: string): string {
  return text.replace(/[‘’]/g, "'").replace(/\s+$/g, "").trim();
}

/** Lower case, without punctuation or a closing "please" or "thanks". */
export function short(text: string): string {
  return plain(text)
    .toLowerCase()
    .replace(/[.,!…]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/ (?:please|thanks|thank you|now|then)$/, "");
}

/** "do it", "yes", "go ahead": an answer to an offer, with no content of its own. */
export function isYes(text: string): boolean {
  const said = short(text);
  const rest = said.replace(YES_OPENERS, "");
  return said !== "" && (rest === "" || YES_REQUESTS.test(rest));
}

export function isNo(text: string): boolean {
  return NO.test(short(text));
}
