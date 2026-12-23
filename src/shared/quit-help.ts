/**
 * Urgent help by country. Contract: docs/contracts/quitting.md, "Urgent help".
 *
 * Every number was read on an official source (`source`) on CHECKED_ON. Never add one from memory:
 * if the official page cannot be read, leave it out and let the directory cover it.
 */
export const HELP_CHECKED_ON = "2026-12-23";

/** Lists helplines in most countries. Shown to everyone, and on its own where no line is listed. */
export const HELP_DIRECTORY = { name: "Find a Helpline", url: "https://findahelpline.com/" };

export interface Helpline {
  name: string;
  /** What to dial, as written on the source. */
  number: string;
  about: string;
  source: string;
}

export interface CountryHelp {
  code: string;
  name: string;
  emergency: string[];
  lines: Helpline[];
}

const SAMARITANS = "https://www.samaritans.org/how-we-can-help/contact-samaritan/";

export const COUNTRY_HELP: readonly CountryHelp[] = [
  {
    code: "AU",
    name: "Australia",
    emergency: ["000"],
    lines: [
      {
        name: "Lifeline",
        number: "13 11 14",
        about: "Crisis support, day and night",
        source: "https://www.lifeline.org.au/",
      },
      {
        name: "National Alcohol and Other Drug Hotline",
        number: "1800 250 015",
        about: "Alcohol and other drugs",
        source: "https://www.health.gov.au/contacts/national-alcohol-and-other-drug-hotline",
      },
      {
        name: "Gambling Help",
        number: "1800 858 858",
        about: "Gambling",
        source: "https://www.lifeline.org.au/get-help/national-services/gambling-help-online",
      },
    ],
  },
  {
    code: "CA",
    name: "Canada",
    emergency: ["911"],
    lines: [
      {
        name: "9-8-8 Suicide Crisis Helpline",
        number: "988",
        about: "Call or text, day and night",
        source: "https://988.ca/",
      },
      {
        name: "Quit smoking line",
        number: "1-866-366-3667",
        about: "Smoking and vaping",
        source:
          "https://www.canada.ca/en/health-canada/services/substance-use/get-help-with-substance-use.html",
      },
    ],
  },
  {
    code: "FR",
    name: "France",
    emergency: ["112"],
    lines: [
      {
        name: "3114",
        number: "3114",
        about: "Crisis support, day and night",
        source: "https://3114.fr/",
      },
    ],
  },
  {
    code: "IE",
    name: "Ireland",
    emergency: ["112", "999"],
    lines: [
      {
        name: "Samaritans",
        number: "116 123",
        about: "Someone to talk to, day and night",
        source: SAMARITANS,
      },
      {
        name: "HSE Drugs and Alcohol Helpline",
        number: "1800 459 459",
        about: "Monday to Friday, 9.30am to 5.30pm",
        source: "https://www2.hse.ie/services/habit-addiction/drugs-and-alcohol-helpline/",
      },
    ],
  },
  {
    code: "NZ",
    name: "New Zealand",
    emergency: ["111"],
    lines: [
      {
        name: "1737",
        number: "1737",
        about: "Call or text a counsellor, day and night",
        source: "https://1737.org.nz/",
      },
      {
        name: "Alcohol Drug Helpline",
        number: "0800 787 797",
        about: "Alcohol and other drugs",
        source: "https://1737.org.nz/",
      },
    ],
  },
  {
    code: "GB",
    name: "United Kingdom",
    emergency: ["999"],
    lines: [
      {
        name: "Samaritans",
        number: "116 123",
        about: "Someone to talk to, day and night",
        source: SAMARITANS,
      },
      {
        name: "Drinkline",
        number: "0300 123 1110",
        about: "Alcohol. Weekdays 9am to 8pm, weekends 11am to 4pm",
        source: "https://www.nhs.uk/live-well/alcohol-advice/alcohol-support/",
      },
      {
        name: "FRANK",
        number: "0300 123 6600",
        about: "Drugs",
        source: "https://www.nhs.uk/live-well/addiction-support/drug-addiction-getting-help/",
      },
      {
        name: "National Gambling Helpline",
        number: "0808 8020 133",
        about: "Gambling, day and night",
        source: "https://www.nhs.uk/live-well/addiction-support/gambling-addiction/",
      },
    ],
  },
  {
    code: "US",
    name: "United States",
    emergency: ["911"],
    lines: [
      {
        name: "988 Suicide and Crisis Lifeline",
        number: "988",
        about: "Call or text, day and night",
        source: "https://988lifeline.org/",
      },
      {
        name: "SAMHSA National Helpline",
        number: "1-800-662-4357",
        about: "Alcohol and drugs, finding treatment, day and night",
        source: "https://www.samhsa.gov/find-help/helplines/national-helpline",
      },
      {
        name: "Problem gambling helpline",
        number: "1-800-697-3738",
        about: "Gambling",
        source: "https://www.ncpgambling.org/help-treatment/",
      },
      {
        name: "Quitline",
        number: "1-800-784-8669",
        about: "Smoking and vaping",
        source: "https://www.cdc.gov/tobacco/campaign/tips/quit-smoking/",
      },
    ],
  },
  // 112 works everywhere in the EU: https://digital-strategy.ec.europa.eu/en/policies/112
  ...(
    [
      ["AT", "Austria"],
      ["BE", "Belgium"],
      ["BG", "Bulgaria"],
      ["HR", "Croatia"],
      ["CY", "Cyprus"],
      ["CZ", "Czechia"],
      ["DK", "Denmark"],
      ["EE", "Estonia"],
      ["FI", "Finland"],
      ["DE", "Germany"],
      ["GR", "Greece"],
      ["HU", "Hungary"],
      ["IT", "Italy"],
      ["LV", "Latvia"],
      ["LT", "Lithuania"],
      ["LU", "Luxembourg"],
      ["MT", "Malta"],
      ["NL", "Netherlands"],
      ["PL", "Poland"],
      ["PT", "Portugal"],
      ["RO", "Romania"],
      ["SK", "Slovakia"],
      ["SI", "Slovenia"],
      ["ES", "Spain"],
      ["SE", "Sweden"],
    ] as const
  ).map(([code, name]) => ({ code, name, emergency: ["112"], lines: [] })),
];

/** Saved when the person's country is not in the list. */
export const OTHER_COUNTRY = "ZZ";

export const helpFor = (code: string | null) =>
  COUNTRY_HELP.find((country) => country.code === code) ?? null;

/** Only the digits and a leading plus, for a tel: or sms: link. */
export const dialable = (number: string) => number.replace(/(?!^\+)\D/g, "");

/** Stopping these suddenly can be dangerous, so the app says to see a doctor first. */
export function doctorFirst(type: string): string | null {
  if (type === "alcohol")
    return "Talk to a doctor before you stop or cut down if you drink most days. Stopping suddenly can be dangerous. Shaking, seizures, confusion or seeing things that are not there need emergency help.";
  if (type === "custom")
    return "If this is a medicine or drug your body may depend on, such as a benzodiazepine or an opioid, talk to a doctor before you stop. Stopping suddenly can be dangerous.";
  return null;
}
