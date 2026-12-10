import { FLAG_SHAPE, scrubFlags } from "./flags.ts";

export type HomeWriteup = {
  slug: string;
  title: string;
  event: string;
  field: string;
  vulnerability: string;
  date: string;
  draft?: true;
};

type HomeSource = {
  slug: string;
  title: string;
  date: string;
  ctf?: string;
  field?: string;
  vulnerability?: string;
  objective?: string;
  draft?: boolean;
};

const poolLimit = 4096;
const kolkataDate = new Intl.DateTimeFormat("en", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function safeLine(value: string | undefined, length: number) {
  return Array.from(
    scrubFlags(value ?? "")
      .replace(/\s+/g, " ")
      .trim()
  )
    .slice(0, length)
    .join("");
}

export function homeWriteups(
  entries: HomeSource[],
  includeDrafts = false
): HomeWriteup[] {
  return entries.flatMap((entry) => {
    if (
      !entry.ctf ||
      (!includeDrafts && entry.draft) ||
      FLAG_SHAPE.test(entry.slug)
    )
      return [];
    const event = safeLine(entry.ctf, 44);
    const title = safeLine(entry.title, 120);
    const vulnerability = safeLine(entry.vulnerability, 120);
    const objective = safeLine(entry.objective, 120);
    return event && title
      ? [
          {
            slug: entry.slug,
            title,
            event,
            field: safeLine(entry.field, 24) || "misc",
            vulnerability:
              (vulnerability !== "[flag removed]" && vulnerability) ||
              objective,
            date: safeLine(entry.date, 10),
            ...(entry.draft && { draft: true as const }),
          },
        ]
      : [];
  });
}

export function kolkataDaySeed(now: Date): string {
  const parts = new Map(
    kolkataDate.formatToParts(now).map(({ type, value }) => [type, value])
  );
  return (
    parts.get("year") + (parts.get("month") ?? "") + (parts.get("day") ?? "")
  );
}

const order = (a: HomeWriteup, b: HomeWriteup) =>
  a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;

function setId(items: HomeWriteup[]) {
  return items
    .map(({ slug }) => slug)
    .sort()
    .join("\0");
}

function variedSets(entries: HomeWriteup[]) {
  const sets = new Map<string, { items: HomeWriteup[]; events: number }>();
  for (const [offset, anchor] of entries.entries()) {
    const ordered = entries.slice(offset + 1).concat(entries.slice(0, offset));
    const items = [anchor];
    const fields = new Set([anchor.field]);
    const events = new Set([anchor.event]);
    while (ordered.length && items.length < 3) {
      const fieldIsNew = (item: HomeWriteup) => !fields.has(item.field);
      const eventIsNew = (item: HomeWriteup) => !events.has(item.event);
      const next =
        ordered.find((item) => fieldIsNew(item) && eventIsNew(item)) ??
        ordered.find(fieldIsNew) ??
        ordered.find(eventIsNew) ??
        ordered[0];
      if (!next) break;
      ordered.splice(ordered.indexOf(next), 1);
      items.push(next);
      fields.add(next.field);
      events.add(next.event);
    }
    const key = setId(items);
    if (!sets.has(key)) sets.set(key, { items, events: events.size });
  }
  return [...sets.values()];
}

function preferEvents(sets: ReturnType<typeof variedSets>) {
  const best = Math.max(0, ...sets.map(({ events }) => events));
  return sets.filter(({ events }) => events === best);
}

export function dailyWriteups(
  entries: HomeWriteup[],
  now: Date
): HomeWriteup[] {
  const ordered = [...entries].sort(order);
  if (ordered.length <= 3) return ordered;
  const choices = variedSets(ordered);
  const diverse = preferEvents(choices);
  // Keep a rotation even if the most event-diverse set is unique.
  const sets = diverse.length > 1 ? diverse : choices;
  const seed = kolkataDaySeed(now);
  const day =
    Date.UTC(
      Number(seed.slice(0, 4)),
      Number(seed.slice(4, 6)) - 1,
      Number(seed.slice(6))
    ) / 86_400_000;
  return sets[day % sets.length]?.items ?? [];
}

export function shuffledWriteups(
  entries: HomeWriteup[],
  current: HomeWriteup[],
  random: number
) {
  const choices = preferEvents(
    variedSets([...entries].sort(order)).filter(
      ({ items }) => setId(items) !== setId(current)
    )
  );
  return choices[Math.floor(random * choices.length)]?.items ?? current;
}

export function compactWriteupPool(
  entries: HomeWriteup[],
  initial: HomeWriteup[]
) {
  const pool = [...initial];
  const added = new Set(initial.map(({ slug }) => slug));
  const fields = new Set(initial.map(({ field }) => field));
  const events = new Set(initial.map(({ event }) => event));
  const ranked = [...entries].sort(
    (a, b) =>
      Number(fields.has(a.field)) - Number(fields.has(b.field)) ||
      Number(events.has(a.event)) - Number(events.has(b.event)) ||
      order(a, b)
  );
  const encoder = new TextEncoder();
  for (const entry of ranked) {
    if (added.has(entry.slug)) continue;
    if (encoder.encode(JSON.stringify([...pool, entry])).length > poolLimit)
      continue;
    pool.push(entry);
    added.add(entry.slug);
  }
  return pool;
}
