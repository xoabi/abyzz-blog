import { flagValues, scrubFlags } from "./flags.ts";

const labels = [
  "category",
  "field",
  "vulnerability",
  "objective",
  "difficulty",
  "points",
  "flag",
];
const label = String.raw`(?:\*\*|__)?(${labels.join("|")})\s*:(?:\*\*|__)?[ \t]*`;

export function parseWriteupHeader(source: string) {
  const result: Record<string, string> = {};
  let started = false;
  let preambleLines = 0;
  for (const line of source.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const text = line.replace(/^\s*[-*]\s+/, "").trim();
    const segments = [
      ...text.matchAll(new RegExp("(^|[ \\t]+)" + label, "gi")),
    ];
    if (!segments.length || segments[0]?.index !== 0) {
      if (started || ++preambleLines > 2) break;
      continue;
    }
    started = true;
    for (const [index, match] of segments.entries()) {
      const key = match[2]?.toLowerCase();
      if (!key) continue;
      const value = text
        .slice(match.index + match[0].length, segments[index + 1]?.index)
        .trim()
        .replace(/^(?:\*\*|__)|(?:\*\*|__)$/g, "");
      if (value) result[key] = value;
    }
  }
  return result;
}

const fieldAliases: Record<string, string> = {
  "web exploitation": "web",
  "web security": "web",
  "web-exploitation": "web",
  "reverse engineering": "reversing",
  "reverse-engineering": "reversing",
  rev: "reversing",
  reverse: "reversing",
  DFIR: "forensics",
  dfir: "forensics",
  cryptography: "crypto",
  infrastructure: "infra",
  steganography: "steg",
  stego: "steg",
  "incident response": "ir",
  "industrial control": "ot",
  "machine learning": "aiml",
};

export const writeupField = (value: string) =>
  fieldAliases[value.trim().toLowerCase()] ??
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export function challengeFromTitle(title: string) {
  const track =
    "web|api|crypto|forensics|dfir|reverse|reversing|rev|infra|mobile|ot|llm|aiml|steg|stego|misc|ir|pwn|osint|cloud";
  const pattern = new RegExp("\\b(" + track + ")[\\s_-]*(\\d+)\\b", "gi");
  const matches = [...title.matchAll(pattern)];
  const match = matches.at(-1);
  return match?.[1] && match[2]
    ? { track: writeupField(match[1]), challengeNumber: Number(match[2]) }
    : {};
}

export function writeupSummary(
  input: {
    summary?: string;
    vulnerability?: string;
    objective?: string;
    event?: string;
    field: string;
  },
  literals: readonly string[] = []
): string {
  const { summary, vulnerability, objective, event, field } = input;
  const clean = (value: string) =>
    scrubFlags(value, literals).replace(/\s+/g, " ").trim().slice(0, 160);
  return (
    [summary, vulnerability, objective]
      .filter(
        (value): value is string =>
          typeof value === "string" && Boolean(value.trim())
      )
      .map(clean)
      .find((value) => value && value !== "[flag removed]") ||
    clean((event || "Experiment") + " writeup, " + field)
  );
}

export function controlledTags(
  source: string,
  vocabulary: Record<string, string[]>,
  explicitFlag?: unknown
): string[] {
  const normalized = scrubFlags(
    source.toLowerCase(),
    flagValues(source, explicitFlag)
  )
    .normalize("NFKC")
    .replace(/[^a-z0-9]+/g, " ");
  const padded = " " + normalized + " ";
  return Object.entries(vocabulary)
    .filter(([tag, aliases]) =>
      [tag, ...aliases].some((alias) =>
        padded.includes(
          " " +
            alias
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, " ")
              .trim() +
            " "
        )
      )
    )
    .slice(0, 6)
    .map(([tag]) => tag);
}
