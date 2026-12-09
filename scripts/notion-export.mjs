import path from "node:path";

export const portablePath = (value) => value.replaceAll("\\", "/");
export const stripNotionId = (value) =>
  value
    .replace(
      /(?:^|[\s_-])(?:[a-f\d]{32}|[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12})$/i,
      ""
    )
    .trim();

const properties = new Map([
  ["title", "title"],
  ["name", "title"],
  ["date", "date"],
  ["created", "created"],
  ["created time", "created"],
  ["tags", "tags"],
  ["category", "category"],
  ["field", "field"],
  ["ctf", "ctf"],
  ["event", "event"],
  ["status", "status"],
  ["difficulty", "difficulty"],
  ["points", "points"],
  ["summary", "summary"],
  ["description", "description"],
]);

export function readNotionProperties(source) {
  const lines = source.split(/\r?\n/);
  let start = lines.findIndex((line) => line.trim());
  if (start < 0) return { content: source, properties: {} };
  if (/^# /.test(lines[start])) start++;
  while (start < lines.length && !lines[start].trim()) start++;
  let last = start;
  const data = {};
  while (last < lines.length) {
    const match = /^(?:\*\*)?([\w ]{1,40})(?:\*\*)?:(?:\*\*)?\s+(.+)$/.exec(
      lines[last].trim()
    );
    const property = match && properties.get(match[1].toLowerCase());
    if (!property) break;
    let value = match[2].trim();
    const calendarDate = /^[a-z]{3,9} \d{1,2}, \d{4}\b/i.exec(value)?.[0];
    if ((property === "date" || property === "created") && calendarDate) {
      const date = new Date(calendarDate + " UTC");
      if (Number.isFinite(date.getTime()))
        value = date.toISOString().slice(0, 10);
    }
    data[property] = value;
    last++;
  }
  return {
    properties: data,
    content: [...lines.slice(0, start), ...lines.slice(last)].join("\n"),
  };
}

export function decodeTarget(target) {
  const unwrapped = target.trim().replace(/^<|>$/g, "").split(/[?#]/, 1)[0];
  try {
    return portablePath(decodeURIComponent(unwrapped));
  } catch {
    return portablePath(unwrapped);
  }
}

export function noteRelativePath(note, target) {
  const normalized = path.posix.normalize(
    path.posix.join(path.posix.dirname(portablePath(note)), target)
  );
  return normalized === ".." || normalized.startsWith("../")
    ? undefined
    : normalized;
}

export function convertNotionLine(line) {
  return line
    .replace(/^\s*<summary[^>]*>\s*(.*?)\s*<\/summary>\s*$/i, "### $1")
    .replace(/^\s*<\/?details(?:\s[^>]*)?>\s*$/i, "")
    .replace(/^\s*<aside(?:\s[^>]*)?>(.*?)<\/aside>\s*$/i, "> [!note]\n> $1")
    .replace(
      /^(#{1,6}\s+)\s*(?:[▸▾▶]\s*)?(.+)$/,
      (_, prefix, title) => prefix + stripNotionId(title)
    );
}
