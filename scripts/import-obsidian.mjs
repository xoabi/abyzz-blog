import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { isIP } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import sharp from "sharp";
import { parseContentMatter } from "../lib/content-matter.mjs";
import {
  convertNotionLine,
  decodeTarget,
  noteRelativePath,
  portablePath,
  readNotionProperties,
  stripNotionId,
} from "./notion-export.mjs";

const hash = (value) => createHash("sha256").update(value).digest("hex");
const key = (name) => name.normalize("NFC").trim().toLowerCase();
const slugify = (name) =>
  name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 68)
    .replace(/-$/, "");
const eventNames = { kpmg: "KPMG CTF '26", zephyr: "Zephyr CTF '26" };
const fields = {
  web: /^(web|web-exploitation|web-security)$/,
  pwn: /^(pwn|binary-exploitation)$/,
  crypto: /^(crypto|cryptography)$/,
  forensics: /^(forensics|dfir|digital-forensics)$/,
  reverse: /^(reverse|rev|reversing|reverse-engineering)$/,
  osint: /^osint$/,
  stego: /^(stego|steganography)$/,
};
const imageExtensions = /\.(?:png|jpe?g|gif|webp|avif|tiff?)$/i;

async function walk(folder, subdirectory = "") {
  let entries;
  try {
    entries = await readdir(path.join(folder, subdirectory), {
      withFileTypes: true,
    });
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
  const found = [];
  for (const entry of entries.sort((a, b) =>
    a.name.localeCompare(b.name, "en")
  )) {
    const relative = path.join(subdirectory, entry.name);
    if (entry.isDirectory()) found.push(...(await walk(folder, relative)));
    else if (entry.isFile()) found.push(relative);
  }
  return found;
}

const text = (value) =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;
function pickDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime()))
    return value.toISOString().slice(0, 10);
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\d\b/.test(value))
    return undefined;
  const iso = value.slice(0, 10);
  return Number.isFinite(Date.parse(iso)) &&
    new Date(iso).toISOString().slice(0, 10) === iso
    ? iso
    : undefined;
}

function lineFlags(line, status) {
  const flags = [];
  const checks = [
    [
      "API key",
      /\b(?:sk_(?:live|test)_[\w-]{12,}|AKIA[A-Z0-9]{16}|api[_ -]?key\s*[:=]\s*["']?[\w.\-/+]{12,})/i,
    ],
    [
      "token",
      /\b(?:gh[pousr]_[\w]{16,}|(?:access[_ -]?token|authorization)\s*[:=]\s*["']?(?:bearer\s+)?[\w.\-/+]{12,})/i,
    ],
    ["private key", /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/],
    ["password", /\b(?:passwd|password)\s*[:=]\s*["']?[^\s"'.,]{4,}/i],
    ["cookie", /\b(?:(?:set-)?cookie|sessionid)\s*[:=]\s*["']?[^\s"'.,]{4,}/i],
    ["JWT", /\beyJ[\w-]{4,}\.[\w-]{6,}\.[\w-]{6,}/],
    ["email address", /\b[\w.+%-]+@[\w.-]+\.[a-z]{2,}\b/i],
    [
      "phone number",
      /(?<!\w)(?:\+\d{1,3}[ .-]?)?(?:\(\d{3}\)|\d{3})[ .-]?\d{3}[ .-]?\d{4}(?!\w)/,
    ],
    ["absolute Windows path", /(?:^|[^\w])[a-z]:[\\/]/i],
    [
      "machine username",
      /(?:[\\/]Users[\\/]|\/home\/|\\wsl(?:\.localhost|\$)\\[^\\]+\\home\\)[\w.-]+|\b(?:xoabi|Administrator)\b/i,
    ],
  ];
  for (const [name, pattern] of checks)
    if (pattern.test(line)) flags.push(name);
  const publicAddress =
    (line.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g) ?? []).some((address) => {
      if (isIP(address) !== 4) return false;
      const [a, b] = address.split(".").map(Number);
      return !(
        a === 0 ||
        a === 10 ||
        a === 127 ||
        a >= 224 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && (b === 0 || b === 168)) ||
        (a === 198 && (b === 18 || b === 19 || b === 51)) ||
        (a === 203 && b === 0) ||
        (a === 100 && b >= 64 && b <= 127)
      );
    }) ||
    (line.match(/\b[0-9a-f:]{4,}:[0-9a-f:]*\b/gi) ?? []).some(
      (address) =>
        isIP(address) === 6 &&
        /^[23]/.test(address) &&
        !/^2001:db8:/i.test(address)
    );
  if (publicAddress) flags.push("public IP address");
  if (
    !["ended", "retired"].includes(status) &&
    /\b(?:[\w-]*ctf[\w-]*|flag|kpmg|zephyr)\{[^{}\s]{3,}}/i.test(line)
  )
    flags.push("possible flag for an active or unconfirmed challenge");
  return flags;
}

function tagsOf(value) {
  const tags = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/[,\s]+/)
      : [];
  return tags
    .filter((tag) => typeof tag === "string")
    .map((tag) => key(tag).replace(/^#/, "").replace(/\s+/g, "-"))
    .filter(Boolean);
}

function metadata(relative, raw, mtime, report) {
  let parsed;
  try {
    parsed = parseContentMatter(raw);
  } catch {
    report.push(`${relative}: invalid frontmatter, skipped`);
    return null;
  }
  const { properties, content } = readNotionProperties(parsed.content);
  const data = { ...properties, ...parsed.data };
  const title =
    stripNotionId(
      text(data.title) ??
        content.match(/^#\s+(.+)$/m)?.[1]?.trim() ??
        path.basename(relative, path.extname(relative))
    ) || "Untitled note";
  const date = pickDate(data.date) ?? pickDate(data.created) ?? pickDate(mtime);
  const container = relative.split(path.sep);
  const event = key(container[0]);
  const ctf =
    (container.length > 1 && Object.hasOwn(eventNames, event)
      ? eventNames[event]
      : undefined) ??
    text(data.ctf) ??
    text(data.event) ??
    (container.length > 1 ? container[0] : "Other");
  const tags = [
    ...new Set([
      ...tagsOf(data.tags),
      ...tagsOf(
        Array.from(
          content.matchAll(/(?:^|\s)#([\p{L}\p{N}_/-]+)/gu),
          (item) => item[1]
        )
      ),
    ]),
  ];
  const field =
    Object.entries(fields).find(([, pattern]) =>
      [data.field, data.category, ...tags, ...container.slice(0, -1)].some(
        (value) => typeof value === "string" && pattern.test(key(value))
      )
    )?.[0] ?? "misc";
  const status = ["ended", "retired", "active"].find(
    (value) => value === key(text(data.status) ?? "")
  );
  return {
    content,
    title,
    date,
    category: field,
    field,
    ctf,
    event: ctf,
    tags,
    summary: (
      text(data.summary) ??
      text(data.description) ??
      `Writeup from ${ctf}.`
    ).slice(0, 400),
    ...(status ? { status } : {}),
    ...(text(data.difficulty) ? { difficulty: data.difficulty.trim() } : {}),
    ...((typeof data.points === "number" && Number.isFinite(data.points)) ||
    text(data.points)
      ? { points: data.points }
      : {}),
  };
}

function indexByAlias(items, aliases) {
  const lookup = new Map();
  for (const item of items) {
    for (const alias of aliases(item)) {
      const normalized = key(alias);
      if (!lookup.has(normalized)) lookup.set(normalized, item);
      else if (lookup.get(normalized) !== item) lookup.set(normalized, null);
    }
  }
  return lookup;
}

const markdownLabel = (value) =>
  value.replace(/[\\\[\]`*_<>]/g, "\\$&").replace(/[\r\n]+/g, " ");
function assignSlugs(notes) {
  for (const note of notes) {
    const relative = note.relative.split(path.sep);
    const event =
      relative.length > 1 ? slugify(relative[0]) || "notes" : "notes";
    const title =
      slugify(
        stripNotionId(path.basename(note.relative, path.extname(note.relative)))
      ) || "note";
    note.slug = `obsidian-${event}-${title}-${hash(relative.join("/")).slice(0, 10)}`;
  }
}

async function convert(
  source,
  {
    note,
    noteIndex,
    attachmentIndex,
    adjacentImages,
    notes,
    attachments,
    publicEntries,
    report,
    auditOnly,
    inventory,
  }
) {
  const processText = async (block) => {
    const pieces = block.split(
      /(`+[^`\n]+`+|%%[\s\S]*?%%|!?\[\[[^\]\n]+\]\]|!\[[^\]\n]*\]\([^)\n]+\))/g
    );
    const result = [];
    for (const piece of pieces) {
      if (piece.startsWith("%%")) continue;
      const link = /^(!?)\[\[([^\]\n]+)\]\]$/.exec(piece);
      const image = /^!\[([^\]\n]*)\]\(([^)\n]+)\)$/.exec(piece);
      if (!link && !image) {
        result.push(
          piece.startsWith("`")
            ? piece
            : piece.replace(/(?<![\w$])\$([^$\n]+)\$(?!\$)/g, "`$1`")
        );
        continue;
      }
      const [target, alias] = link
        ? link[2].split("|", 2)
        : [image[2].trim(), image[1]];
      const decoded = decodeTarget(target);
      const lookupName = decoded.replace(/\.md$/i, "");
      const leaf = path.posix.basename(decoded);
      const embedded = !link || Boolean(link[1]);
      if (embedded && /\.[a-z0-9]{2,8}$/i.test(leaf) && !/\.md$/i.test(leaf)) {
        const isLocal = !/^(?:\/|[\w+.-]+:)/.test(decoded);
        const adjacent =
          isLocal &&
          adjacentImages.get(
            key(noteRelativePath(note.relative, decoded) ?? "")
          );
        const relative =
          adjacent || (isLocal && attachmentIndex.get(key(leaf)));
        const alt = markdownLabel(
          (!link && alias) ||
            stripNotionId(path.parse(leaf).name).replace(/[-_]+/g, " ")
        );
        if (!relative || !imageExtensions.test(leaf)) {
          if (imageExtensions.test(leaf)) note.missingImages++;
          report.push(
            `${note.relative}: ${relative ? "unsupported" : "unresolved"} ${imageExtensions.test(leaf) ? "image" : "attachment"} reference`
          );
          result.push(alt);
          continue;
        }
        note.foundImages++;
        if (lineFlags(leaf, note.status).length) {
          report.push(
            `${note.relative}: attachment filename flagged by privacy scan`
          );
          result.push(alt);
          continue;
        }
        const identity = (adjacent ? "note:" : "") + portablePath(relative);
        const name = hash(identity).slice(0, 16) + ".webp";
        const webPath = `/entries/${note.slug}/${name}`;
        if (!auditOnly && !inventory.has(webPath)) {
          try {
            const bytes = await sharp(
              path.join(adjacent ? notes : attachments, relative),
              {
                limitInputPixels: 40_000_000,
              }
            )
              .rotate()
              .resize({ width: 1600, withoutEnlargement: true })
              .webp({ quality: 80 })
              .toBuffer();
            const dest = path.join(publicEntries, note.slug);
            await mkdir(dest, { recursive: true });
            await writeFile(path.join(dest, name), bytes);
            inventory.set(webPath, bytes.length);
            if (bytes.length > 500_000)
              report.push(`${note.relative}: image above 500 KB (${webPath})`);
          } catch {
            report.push(`${note.relative}: could not convert an image`);
            result.push(alt);
            continue;
          }
        }
        const width =
          link && /^\d{1,4}$/.test(alias ?? "")
            ? Math.min(1600, Number(alias))
            : 0;
        result.push(
          `![${alt}](${webPath}${width > 0 ? ` "obsidian-width:${width}"` : ""})`
        );
        continue;
      }
      const localPath = noteRelativePath(note.relative, lookupName) ?? "";
      const match =
        noteIndex.get(key(localPath)) ?? noteIndex.get(key(lookupName));
      const label = markdownLabel(alias || match?.title || decoded);
      if (!match) report.push(`${note.relative}: unresolved note link`);
      result.push(match ? `[${label}](/operations/${match.slug})` : label);
    }
    return result.join("");
  };

  const out = [];
  let prose = [];
  let fenced;
  let math = false;
  let aside = false;
  const flush = async () => {
    if (prose.length) out.push(await processText(prose.join("\n")));
    prose = [];
  };
  for (const originalLine of source.replace(/\r\n/g, "\n").split("\n")) {
    if (!fenced && !math && /^\s*<aside(?:\s[^>]*)?>\s*$/i.test(originalLine)) {
      aside = true;
      prose.push("> [!note]");
      continue;
    }
    if (aside && /^\s*<\/aside>\s*$/i.test(originalLine)) {
      aside = false;
      prose.push("");
      continue;
    }
    const converted =
      fenced || math ? originalLine : convertNotionLine(originalLine);
    const line = aside ? "> " + converted : converted;
    if (fenced) {
      if (!fenced.skip) out.push(line);
      const end = line.match(/^\s{0,3}(`{3,}|~{3,})\s*$/)?.[1];
      if (
        end &&
        end[0] === fenced.fence[0] &&
        end.length >= fenced.fence.length
      )
        fenced = undefined;
      continue;
    }
    if (/^\s*\$\$\s*$/.test(line)) {
      await flush();
      out.push(math ? "```" : "```text");
      math = !math;
      continue;
    }
    if (math) {
      out.push(line);
      continue;
    }
    const start = /^\s{0,3}(`{3,}|~{3,})([^\s`~]*)/.exec(line);
    if (!start) {
      prose.push(line);
      continue;
    }
    await flush();
    const language = start[2];
    const skip =
      /^(?:dataviewjs|dataview|tasks|query|ad-[\w-]+|plugin[\w-]*)$/i.test(
        language
      );
    fenced = { fence: start[1], skip };
    if (skip) report.push(`${note.relative}: removed ${language} block`);
    else out.push(line);
  }
  if (math) out.push("```");
  await flush();
  return out.join("\n").trim() + "\n";
}

const readOptional = async (file) => {
  try {
    return await readFile(file, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
};

function importDigest(body, data) {
  const { importHash: ignored, ...fields } = data;
  void ignored;
  return hash(matter.stringify(body.trim() + "\n", fields));
}

export async function importObsidian({
  notes,
  attachments,
  operations,
  publicEntries,
  report: reportFile,
  auditOnly = false,
  metadataOnly = false,
  events = [],
}) {
  const diagnostics = [];
  const findings = [];
  const inventory = new Map();
  const sourceNotes = [];
  const noteSummaries = [];
  const counts = {
    found: 0,
    written: 0,
    unchanged: 0,
    protected: 0,
    flagged: 0,
  };
  const noteFiles = (await walk(notes)).filter(
    (relative) =>
      !events.length || events.includes(key(relative.split(path.sep)[0]))
  );
  for (const relative of noteFiles.filter((file) => /\.md$/i.test(file))) {
    counts.found++;
    const source = path.join(notes, relative);
    const raw = await readFile(source, "utf8");
    const entry = metadata(
      relative,
      raw,
      (await stat(source)).mtime,
      diagnostics
    );
    const flags = raw
      .split(/\r?\n/)
      .flatMap((line, index) =>
        lineFlags(line, entry?.status).map((type) => ({
          type,
          line: index + 1,
        }))
      );
    if (flags.length) counts.flagged++;
    const title =
      entry?.title ??
      stripNotionId(path.basename(relative, path.extname(relative)));
    const safeTitle = lineFlags(title).length ? "[REDACTED title]" : title;
    findings.push(
      ...flags.map(({ type, line }) => `${safeTitle} · line ${line}: ${type}`)
    );
    const summary = {
      title: safeTitle,
      ctf: entry?.ctf ?? eventNames[relative.split(path.sep)[0]] ?? "Other",
      field: entry?.field ?? "—",
      words: ((entry?.content ?? raw).match(/\S+/g) ?? []).length,
      foundImages: 0,
      missingImages: 0,
      flags,
      result: entry ? "Audited" : "Skipped: invalid frontmatter",
    };
    noteSummaries.push(summary);
    if (entry)
      sourceNotes.push({
        ...entry,
        relative,
        sourceHash: hash(raw),
        summaryRow: summary,
      });
  }
  assignSlugs(sourceNotes);
  const attachmentFiles = await walk(attachments);
  for (const relative of attachmentFiles) {
    for (const flag of lineFlags(path.basename(relative)))
      findings.push(`Attachment filename: ${flag}`);
  }
  const adjacentImages = new Map();
  for (const relative of noteFiles.filter((file) =>
    imageExtensions.test(file)
  )) {
    adjacentImages.set(key(portablePath(relative)), relative);
    for (const flag of lineFlags(path.basename(relative)))
      findings.push(`Note-adjacent image filename: ${flag}`);
  }
  const attachmentIndex = indexByAlias(attachmentFiles, (relative) => [
    path.basename(relative),
  ]);
  const noteIndex = indexByAlias(
    sourceNotes.filter(({ summaryRow }) => !summaryRow.flags.length),
    (note) => [
      note.title,
      path.basename(note.relative, ".md"),
      note.relative.split(path.sep).join("/").replace(/\.md$/i, ""),
    ]
  );
  for (const note of sourceNotes) {
    const { content, relative, slug, summaryRow, ...frontmatter } = note;
    const flagged = Boolean(summaryRow.flags.length);
    const conversion = {
      note: { ...summaryRow, relative, slug, status: note.status },
      noteIndex,
      attachmentIndex,
      adjacentImages,
      notes,
      attachments,
      publicEntries,
      report: diagnostics,
      auditOnly: true,
      inventory,
    };
    if (auditOnly || metadataOnly || flagged) {
      await convert(content, conversion);
      summaryRow.foundImages = conversion.note.foundImages;
      summaryRow.missingImages = conversion.note.missingImages;
      if (auditOnly || (flagged && !metadataOnly)) {
        if (flagged && !auditOnly)
          summaryRow.result = "Skipped: privacy findings";
        continue;
      }
    }
    const output = path.join(operations, slug + ".md");
    let previous = null;
    const current = !auditOnly && (await readOptional(output));
    if (current) {
      try {
        previous = parseContentMatter(current);
      } catch {}
      if (
        !previous ||
        previous.data.source !== "obsidian" ||
        previous.data.edited ||
        previous.data.importHash !==
          importDigest(previous.content, previous.data)
      ) {
        counts.protected++;
        summaryRow.result = "Preserved hand-edited draft";
        diagnostics.push(`${relative}: preserved hand-edited draft`);
        continue;
      }
      if (
        previous.data.sourceHash === note.sourceHash &&
        Boolean(previous.data.metadataOnly) === metadataOnly
      ) {
        counts.unchanged++;
        summaryRow.result = "Unchanged";
        continue;
      }
    }
    if (
      !auditOnly &&
      (await readOptional(path.join(operations, slug + ".mdx"))) !== null
    ) {
      counts.protected++;
      summaryRow.result = "Preserved hand-authored MDX";
      diagnostics.push(`${relative}: preserved hand-authored MDX entry`);
      continue;
    }
    const redacted = summaryRow.flags.some(({ type }) =>
      ["API key", "token", "private key", "password", "cookie", "JWT"].includes(
        type
      )
    );
    const body = metadataOnly
      ? "Draft shell for editorial review.\n" +
        (redacted ? "\n[REDACTED]\n" : "")
      : await convert(content, { ...conversion, auditOnly: false });
    summaryRow.foundImages = conversion.note.foundImages;
    summaryRow.missingImages = conversion.note.missingImages;
    const editorialFields = metadataOnly
      ? {
          title: summaryRow.title,
          date: frontmatter.date,
          ctf: frontmatter.ctf,
          event: frontmatter.ctf,
          category: frontmatter.field,
          field: frontmatter.field,
          tags: [frontmatter.field],
          summary: `Writeup from ${frontmatter.ctf}.`,
          sourceHash: frontmatter.sourceHash,
          metadataOnly: true,
        }
      : frontmatter;
    const data = {
      ...editorialFields,
      id:
        previous?.data.id ??
        "EX-" +
          hash(relative.split(path.sep).join("/")).slice(0, 10).toUpperCase(),
      draft: true,
      source: "obsidian",
      edited: false,
    };
    await mkdir(operations, { recursive: true });
    await writeFile(
      output,
      matter.stringify(body, { ...data, importHash: importDigest(body, data) }),
      "utf8"
    );
    counts.written++;
    summaryRow.result = metadataOnly ? "Draft shell written" : "Draft written";
  }
  const bytes = [...inventory.values()].reduce((sum, size) => sum + size, 0);
  const list = (values) =>
    values.length
      ? [...new Set(values)]
          .map((line) => "- " + markdownLabel(line))
          .join("\n")
      : "- None";
  const cell = (value) => markdownLabel(String(value)).replaceAll("|", "\\|");
  const report = [
    "# Obsidian import report",
    "",
    "Only publish writeups for retired or ended challenges, and respect each platform’s and event’s rules on public writeups.",
    "",
    `Mode: ${auditOnly ? "audit only" : metadataOnly ? "metadata-only draft import" : "draft import"}`,
    `Notes: ${counts.found}; written: ${counts.written}; unchanged: ${counts.unchanged}; protected: ${counts.protected}; flagged: ${counts.flagged}`,
    `Images written: ${inventory.size}, ${bytes} bytes`,
    ...(bytes > 20_000_000 ? ["Warning: this import added over 20 MB."] : []),
    "",
    "## Privacy and secret scan",
    "",
    list(findings),
    "",
    "## Per-note inventory",
    "",
    "| Title | Event | Field | Words | Images found | Images missing | Findings (type and line) | Result |",
    "| --- | --- | --- | ---: | ---: | ---: | --- | --- |",
    ...noteSummaries.map(
      (row) =>
        "| " +
        [
          row.title,
          row.ctf,
          row.field,
          row.words,
          row.foundImages,
          row.missingImages,
          row.flags
            .map(({ type, line }) => `${type} (line ${line})`)
            .join("; ") || "—",
          row.result,
        ]
          .map(cell)
          .join(" | ") +
        " |"
    ),
    "",
    "## Import diagnostics",
    "",
    list(diagnostics),
    "",
  ].join("\n");
  await mkdir(path.dirname(reportFile), { recursive: true });
  await writeFile(reportFile, report, "utf8");
  return counts;
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const staging = path.join("docs", "reference", "obsidian-ctf");
  const counts = await importObsidian({
    notes: path.join(staging, "notes"),
    attachments: path.join(staging, "attachments"),
    operations: path.join("content", "operations"),
    publicEntries: path.join("public", "entries"),
    report: path.join("docs", "reference", "import-report.md"),
    auditOnly: process.argv.includes("--audit-only"),
    metadataOnly: process.argv.includes("--metadata-only"),
    events: process.argv.includes("--ctf-batch") ? ["kpmg", "zephyr"] : [],
  });
  console.log(
    `Scanned ${counts.found} notes, wrote ${counts.written} drafts. Review docs/reference/import-report.md.`
  );
}
