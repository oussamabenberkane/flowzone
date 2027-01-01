/**
 * Which small picture goes with a task, read from its title. A guess that is never wrong in a way
 * that matters: the picture only helps to find a task again, and anything unclear gets a leaf.
 */
export type PictureKind =
  | "phone"
  | "mail"
  | "basket"
  | "coin"
  | "book"
  | "pen"
  | "laptop"
  | "people"
  | "heart"
  | "weights"
  | "shoe"
  | "broom"
  | "shirt"
  | "tools"
  | "plant"
  | "bowl"
  | "cup"
  | "drop"
  | "gift"
  | "bag"
  | "car"
  | "paw"
  | "moon"
  | "calendar"
  | "leaf";

/** Checked in order, so the more telling word comes first: "call the vet" is a call. */
const WORDS: ReadonlyArray<readonly [PictureKind, string]> = [
  ["phone", "call|phone|ring|voicemail|facetime"],
  ["mail", "e-?mail|mail|reply|respond|answer|text|message|letter|send|post|write to|write back"],
  ["gift", "gift|present|birthday|party|wedding|anniversary|card for"],
  ["coin", "pay|bill|bills|rent|invoice|tax|taxes|bank|budget|money|refund|insurance|salary|debt"],
  [
    "heart",
    "doctor|dentist|dental|hospital|clinic|medicine|meds|pill|pills|vitamins?|therapy|therapist|health|appointment|checkup|prescription|pharmacy|vaccine",
  ],
  ["basket", "buy|shop|shopping|grocer(?:y|ies)|supermarket|store|order|pick up|milk|bread|eggs"],
  ["paw", "dog|cat|pet|vet|puppy|kitten|litter"],
  ["plant", "water the|plants?|garden|flowers?|tree|seeds?|lawn|weeds?"],
  ["shirt", "laundry|clothes|wash(?:ing)?|iron|wardrobe|closet|shirt|shoes"],
  [
    "broom",
    "clean|tidy|vacuum|sweep|mop|dust|declutter|organi[sz]e|sort|trash|rubbish|garbage|bins?|dishes|kitchen|bathroom|bedroom",
  ],
  [
    "tools",
    "fix|repair|install|replace|assemble|build|mount|paint|plumber|electrician|tap|leak|bulb",
  ],
  ["bag", "trip|travel|flight|fly|pack|packing|hotel|passport|visa|holiday|vacation|suitcase"],
  ["car", "car|drive|garage|petrol|gas|parking|bus|train|taxi|licen[cs]e"],
  [
    "shoe",
    "walk|run|running|jog|hike|steps|stretch|yoga|football|basketball|soccer|tennis|swim|bike|cycling",
  ],
  ["weights", "gym|workout|exercise|training|lift|weights|fitness"],
  ["bowl", "cook|dinner|lunch|breakfast|meal|eat|recipe|bake|food|snack|restaurant"],
  ["cup", "coffee|tea"],
  ["drop", "water|drink|hydrate|shower|bath"],
  [
    "people",
    "meet|meeting|team|check-?in|interview|friend|friends|family|mum|mom|dad|visit|date with|catch up|standup|client|kids?",
  ],
  [
    "book",
    "read|reading|book|study|studying|learn|course|class|lesson|exam|homework|revise|library|chapter|school",
  ],
  [
    "laptop",
    "code|coding|deploy|website|app|bug|computer|laptop|online|upload|download|backup|password|update|slides|presentation|spreadsheet|project|report|brief|design",
  ],
  ["pen", "write|draft|essay|notes?|journal|form|sign|fill|apply|application|cv|resume|list"],
  ["moon", "sleep|nap|rest|bed|meditate|relax|breathe"],
  ["calendar", "plan|book|schedule|reserve|calendar|date|deadline|renew|cancel"],
];

const MATCHERS = WORDS.map(
  ([kind, words]) => [kind, new RegExp(`\\b(?:${words})\\b`, "i")] as const,
);

export function pictureKind(title: string): PictureKind {
  // The first words say what to do, so they decide before the rest gets a say.
  const start = title.split(/\s+/).slice(0, 2).join(" ");
  for (const part of [start, title]) {
    const found = MATCHERS.find(([, matcher]) => matcher.test(part));
    if (found) return found[0];
  }
  return "leaf";
}
