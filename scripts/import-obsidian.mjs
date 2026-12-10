import { createHash } from "node:crypto";
import { mkdir, readFile, realpath, stat, writeFile } from "node:fs/promises";
import { isIP } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import matter from "gray-matter";
import sharp from "sharp";
import { formatDate } from "../lib/format-date.ts";
import { parseContentMatter } from "../lib/content-matter.mjs";
import { redactCredentials } from "./entry-credentials.mjs";
import { convertNote } from "./obsidian-markdown.mjs";
import { flagSafeMetadata, flagValues, scrubFlags } from "../lib/flags.ts";
import {
  challengeFromTitle,
  controlledTags,
  parseWriteupHeader,
  writeupField,
  writeupSummary,
} from "../lib/writeup-fields.ts";
import {
  attachmentResolver,
  below,
  findVault,
  localTarget,
  pathKey,
  readVaultSettings,
  slash,
  walkFiles,
} from "./obsidian-vault.mjs";

const tagVocabulary = JSON.parse(
  await readFile(
    new URL("../content/tag-vocabulary.json", import.meta.url),
    "utf8"
  )
);

const hash = (value) => createHash("sha256").update(value).digest("hex");
const eventNames = new Map([
  ["kpmg", "KPMG CTF '26"],
  ["zephyr", "Zephyr CTF '26"],
]);
const text = (value) => (typeof value === "string" ? value.trim() : "");
const slugPart = (value) =>
  value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
const dateOf = (value) => {
  const date =
    value instanceof Date
      ? value
      : /^\d{4}-\d\d-\d\d/.test(value ?? "")
        ? new Date(value)
        : null;
  return date && Number.isFinite(date.getTime())
    ? date.toISOString().slice(0, 10)
    : undefined;
};
const readOptional = async (filename) => {
  try {
    return await readFile(filename);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
};
const cell = (value) =>
  String(value).replaceAll("|", "\\|").replace(/\r?\n/g, " ");
const table = (rows) =>
  rows.map((row) => "| " + row.map(cell).join(" | ") + " |");
const name = (file) => path.basename(file, path.extname(file));
const imageFiles = /\.(?:png|jpe?g|webp|gif|avif|tiff?|bmp)$/i;
const downloadTypes = new Set([".pdf", ".txt", ".csv", ".json", ".zip"]);

function noteMetadata(data, body, file, folder, modified) {
  const header = parseWriteupHeader(body);
  const title = text(data.title) || name(file);
  const challengeFields = challengeFromTitle(title);
  const event =
    eventNames.get(pathKey(path.basename(folder))) ??
    (text(data.ctf) || text(data.event));
  const categories = new Set([
    "web",
    "api",
    "pwn",
    "crypto",
    "forensics",
    "reversing",
    "osint",
    "steg",
    "infra",
    "mobile",
    "ot",
    "llm",
    "aiml",
    "misc",
    "ir",
    "cloud",
  ]);
  const inferred = [
    challengeFields.track,
    ...path.relative(folder, file).split(path.sep).slice(0, -1),
  ]
    .map((value) => writeupField(text(value)))
    .find((value) => categories.has(value));
  const field =
    writeupField(
      text(data.field) ||
        text(data.category) ||
        text(header.field) ||
        text(header.category)
    ) ||
    inferred ||
    "misc";
  const vulnerability = text(data.vulnerability) || text(header.vulnerability);
  const objective = text(data.objective) || text(header.objective);
  const difficulty = text(data.difficulty) || text(header.difficulty);
  const points =
    typeof data.points === "number"
      ? data.points
      : text(data.points) || text(header.points);
  const heading =
    body
      .trimStart()
      .split("\n", 1)[0]
      ?.replace(/^#{1,6}\s+/, "")
      .trim() ?? "";
  const challenge =
    heading.length <= 90 && /^[\p{L}\d][^.!?[\]:]*$/u.test(heading)
      ? heading
      : "";
  const flags = flagValues(body, data.flag);
  const eventFields = event ? { event, ctf: event } : { event: "" };
  return flagSafeMetadata(
    {
      title,
      date: dateOf(data.date) ?? dateOf(data.created) ?? dateOf(modified),
      category: field,
      field,
      ...eventFields,
      ...challengeFields,
      ...(challenge && { challenge }),
      ...(vulnerability && { vulnerability }),
      ...(objective && { objective }),
      ...(difficulty && { difficulty }),
      ...(text(data.status) && { status: text(data.status) }),
      ...(points !== "" && { points }),
      tags: controlledTags(
        [data.tags, body].filter(Boolean).join("\n"),
        tagVocabulary,
        data.flag
      ),
      summary: writeupSummary(
        {
          summary: text(data.summary),
          vulnerability,
          objective,
          ...(event && { event }),
          field,
        },
        flags
      ),
      flag: data.flag,
    },
    body
  );
}

function auditIndicators(raw, title) {
  const findings = redactCredentials(raw).findings.map((item) => ({
    ...item,
    title,
  }));
  raw.split(/\r?\n/).forEach((line, index) => {
    const report = (type) => findings.push({ type, line: index + 1, title });
    if (/\b(?:[\w-]*ctf[\w-]*|flag|kpmg|zephyr)\{[^{}\s]{3,}}/i.test(line))
      report("possible flag");
    const addresses =
      line.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b|[a-f\d:]*:[a-f\d:]+/gi) ?? [];
    if (addresses.some(isIP)) report("IP address");
  });
  return findings;
}

async function prepareAsset(file, image) {
  const ext = path.extname(file).toLowerCase();
  if (!image) {
    if (!downloadTypes.has(ext)) return null;
    return { extension: ext, bytes: await readFile(file) };
  }
  if (!imageFiles.test(ext)) return null;
  const resize = () =>
    sharp(file, { limitInputPixels: 40_000_000 })
      .autoOrient()
      .resize({ width: 1600, withoutEnlargement: true });
  const webp = await resize()
    .webp({ quality: 80 })
    .toBuffer({ resolveWithObject: true });
  let chosen = webp;
  if (ext === ".png" || webp.info.width <= 200) {
    const png = await resize().png().toBuffer({ resolveWithObject: true });
    if (
      (ext === ".png" && png.info.width <= 200) ||
      png.data.length < webp.data.length
    )
      chosen = png;
  }
  return {
    extension: "." + chosen.info.format,
    bytes: chosen.data,
    width: chosen.info.width,
    height: chosen.info.height,
  };
}

function digest(body, data) {
  const { importHash: ignored, ...fields } = data;
  void ignored;
  return hash(matter.stringify(body.trimEnd() + "\n", fields));
}

export async function importObsidian({
  vault,
  notes,
  operations,
  publishedExperiments,
  draftAssets,
  report: reportFile,
  auditOnly = false,
}) {
  const folders = await Promise.all(notes.map((folder) => realpath(folder)));
  const root = vault ? await realpath(vault) : await findVault(folders[0]);
  for (const folder of folders) {
    if (
      !below(root, folder) ||
      pathKey(await findVault(folder)) !== pathKey(root)
    )
      throw new Error(
        "Note directory is outside the selected vault: " + folder
      );
    if (/^bsides(?:$|[\s_-])/i.test(path.basename(folder)))
      throw new Error("BSides is outside the import scope.");
  }
  if (
    [operations, draftAssets, reportFile].some((target) =>
      below(root, path.resolve(target))
    )
  )
    throw new Error("Import outputs must be outside the vault.");
  const settings = await readVaultSettings(root);
  const resolveAttachment = await attachmentResolver(root, settings);
  const entries = [];
  const findings = [];
  const failures = [];
  const counts = {
    found: 0,
    written: 0,
    protected: 0,
    unchanged: 0,
    images: 0,
    bytes: 0,
  };
  for (const folder of folders) {
    for (const file of await walkFiles(folder, (name) =>
      name.startsWith(".")
    )) {
      if (!/\.md$/i.test(file)) continue;
      counts.found++;
      const raw = (await readFile(file, "utf8")).replace(/\r\n/g, "\n");
      const identity = slash(path.relative(root, file));
      try {
        const { data, content } = parseContentMatter(
          redactCredentials(raw).body
        );
        const info = noteMetadata(
          data,
          content,
          file,
          folder,
          (await stat(file)).mtime
        );
        findings.push(...auditIndicators(raw, info.title));
        const slug =
          "vault-" +
          (slugPart(path.basename(folder)) || "notes") +
          "-" +
          (slugPart(scrubFlags(name(file), flagValues(content, data.flag))) ||
            "note") +
          "-" +
          hash(identity).slice(0, 10);
        entries.push({
          file,
          folder,
          slug,
          info,
          content,
          sourceHash: hash(raw),
          identity,
        });
      } catch {
        failures.push(identity + ": invalid frontmatter or note metadata");
      }
    }
  }
  for (const entry of entries) {
    const output = path.join(operations, entry.slug + ".md");
    const previousBytes = auditOnly ? undefined : await readOptional(output);
    let previous;
    try {
      if (previousBytes)
        previous = parseContentMatter(previousBytes.toString("utf8"));
    } catch {
      // Invalid edits are still owned by the author.
    }
    const published =
      !auditOnly &&
      publishedExperiments &&
      ((await readOptional(
        path.join(publishedExperiments, entry.slug + ".md")
      )) ||
        (await readOptional(
          path.join(publishedExperiments, entry.slug + ".mdx")
        )));
    const protectedDraft =
      published ||
      (previousBytes &&
        (!previous ||
          previous.data.edited ||
          previous.data.source !== "obsidian" ||
          previous.data.importHash !==
            digest(previous.content, previous.data)));
    const assets = new Map();
    const converted = await convertNote(entry.content, {
      auditOnly,
      resolveNote(target, markdown) {
        const decoded = localTarget(target, markdown).replace(/\.md$/i, "");
        if (!decoded) return undefined;
        const relative = slash(
          path.relative(root, path.resolve(path.dirname(entry.file), decoded))
        );
        const candidates = entries.filter(
          (candidate) => candidate.folder === entry.folder
        );
        const exact = candidates.filter((candidate) =>
          [decoded.replace(/^\/+/, ""), relative].some(
            (p) =>
              pathKey(candidate.identity.replace(/\.md$/i, "")) === pathKey(p)
          )
        );
        if (exact.length === 1) return exact[0];
        const aliases = candidates.filter((candidate) =>
          [name(candidate.file), candidate.info.title].some(
            (title) => pathKey(title) === pathKey(decoded)
          )
        );
        return aliases.length === 1 ? aliases[0] : undefined;
      },
      async attachment(target, markdown, image) {
        const { status, files } = resolveAttachment(
          entry.file,
          target,
          markdown || settings.useMarkdownLinks === true
        );
        const candidates = files.map((file) =>
          slash(path.relative(root, file))
        );
        if (status !== "found") return { status, candidates };
        const [file] = files;
        const identity = candidates[0];
        const safePath = await realpath(file);
        if (!below(root, safePath))
          return { status: "outside vault", candidates: [] };
        if (auditOnly) {
          return {
            status,
            candidates,
            url: "/audit-attachment",
            alt: name(file),
            width: 1,
            height: 1,
          };
        }
        let item = assets.get(identity);
        if (!item) {
          const prepared = await prepareAsset(safePath, image).catch(
            () => null
          );
          if (!prepared)
            return { status: "unsupported or unreadable", candidates };
          item = {
            ...prepared,
            image,
            filename: hash(identity).slice(0, 16) + prepared.extension,
          };
          assets.set(identity, item);
        }
        return {
          status,
          candidates,
          width: item.width,
          height: item.height,
          url: "/_drafts/" + entry.slug + "/" + item.filename,
          alt: name(file),
        };
      },
    });
    entry.result = converted;
    if (!converted.fidelity)
      failures.push(entry.identity + ": fidelity check failed");
    const slugId = "EX-" + hash(entry.identity).slice(0, 10).toUpperCase();
    const data = {
      ...entry.info,
      id: previous?.data.id ?? slugId,
      draft: true,
      edited: false,
      source: "obsidian",
      sourceHash: entry.sourceHash,
    };
    entry.job = { assets, output, data, protectedDraft, previousBytes };
  }
  if (!auditOnly && failures.length === 0) {
    for (const entry of entries) {
      const { assets, output, data, protectedDraft, previousBytes } = entry.job;
      if (protectedDraft) {
        counts.protected++;
        continue;
      }
      const body = entry.result.output.trimEnd() + "\n";
      const document = matter.stringify(body, {
        ...data,
        importHash: digest(body, data),
      });
      const assetFolder = path.join(draftAssets, entry.slug);
      for (const asset of assets.values()) {
        const output = path.join(assetFolder, asset.filename);
        if ((await readOptional(output))?.equals(asset.bytes)) continue;
        await mkdir(assetFolder, { recursive: true });
        await writeFile(output, asset.bytes);
        counts.bytes += asset.bytes.length;
        if (asset.image) counts.images++;
      }
      if (previousBytes?.equals(Buffer.from(document))) counts.unchanged++;
      else {
        await mkdir(operations, { recursive: true });
        await writeFile(output, document);
        counts.written++;
      }
    }
  }
  const metric = (entry, key) =>
    entry.result.source[key] + " → " + entry.result.converted[key];
  const eventTags = new Map();
  for (const { info } of entries) {
    const event = info.ctf || "Other experiments";
    const counts = eventTags.get(event) ?? new Map();
    for (const tag of info.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    eventTags.set(event, counts);
  }
  const report = [
    "# Obsidian import report",
    "",
    "Run date: " + formatDate(new Date().toISOString()),
    "Vault: " + root,
    "Obsidian app.json: " + JSON.stringify(settings),
    auditOnly
      ? "Mode: read-only audit. Output counts describe an in-memory conversion. No draft text or assets were written."
      : "Mode: local drafts.",
    "",
    "Review flags, IP addresses and screenshot contents locally. Publish only after the event ends and its rules permit publication.",
    "",
    "## Flag, IP and credential findings",
    "",
    ...(findings.length
      ? findings.map(
          ({ title, line, type }) =>
            "- " + cell(title) + " · line " + line + ": " + type
        )
      : ["- None"]),
    "",
    "## Fidelity",
    "",
    "Counts show source → converted after credential redaction. Missing and ambiguous references are reported explicitly.",
    "",
    ...table([
      [
        "Note",
        "Event",
        "Headings",
        "Code",
        "Images",
        "Links",
        "Words",
        "Result",
      ],
      ["---", "---", "---", "---", "---", "---", "---", "---"],
      ...entries.map((entry) => [
        entry.info.title,
        entry.info.event,
        ...["headings", "code", "images", "links", "words"].map((key) =>
          metric(entry, key)
        ),
        entry.result.fidelity ? "OK" : "Review",
      ]),
    ]),
    "",
    "## Image references",
    "",
    ...entries.flatMap(({ info, result }) =>
      result.images.map(
        ({ target, status, candidates }) =>
          "- " +
          cell(info.title) +
          ": " +
          cell(target) +
          " · " +
          status +
          (candidates.length ? " · " + candidates.map(cell).join(", ") : "")
      )
    ),
    "",
    "## Other references and failures",
    "",
    ...entries.flatMap(({ info, result }) =>
      result.diagnostics
        .filter(({ image }) => !image)
        .map(
          ({ target, status }) =>
            "- " + cell(info.title) + ": " + cell(target) + " · " + status
        )
    ),
    ...failures.map((failure) => "- " + cell(failure)),
    "",
    "## Controlled tags by event",
    "",
    ...Array.from(
      eventTags,
      ([event, counts]) =>
        "- " +
        cell(event) +
        ": " +
        (Array.from(counts, ([tag, count]) => tag + " (" + count + ")").join(
          ", "
        ) || "none")
    ),
    "",
    "Totals: " + JSON.stringify(counts),
    "",
  ].join("\n");
  await mkdir(path.dirname(reportFile), { recursive: true });
  await writeFile(reportFile, report, "utf8");
  if (failures.length && !auditOnly)
    throw new Error(
      "Import stopped before writing drafts. " + failures.join("\n")
    );
  return { ...counts, root, settings, report, failures };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const { values } = parseArgs({
    options: {
      vault: { type: "string" },
      notes: { type: "string", multiple: true },
      "audit-only": { type: "boolean" },
    },
  });
  const base =
    process.platform === "win32"
      ? "C:/Users/xoabi/Documents/D/obsidian"
      : "/mnt/c/Users/xoabi/Documents/D/obsidian";
  let vault = values.vault;
  if (!vault && !values.notes) {
    const current = path.join(base, "vault");
    const exists = await stat(path.join(current, "kpmg")).catch(() => null);
    const zephyr = await stat(path.join(current, "zephyr")).catch(() => null);
    vault =
      exists?.isDirectory() && zephyr?.isDirectory()
        ? current
        : path.join(base, "notion");
  }
  const notes =
    values.notes?.map((folder) =>
      vault ? path.resolve(vault, folder) : path.resolve(folder)
    ) ?? [...eventNames.keys()].map((folder) => path.join(vault, folder));
  const result = await importObsidian({
    vault,
    notes,
    operations: path.resolve("content/_drafts/experiments"),
    publishedExperiments: path.resolve("content/experiments"),
    draftAssets: path.resolve("content/_drafts/assets"),
    report: path.resolve("docs/reference/import-report.md"),
    auditOnly: values["audit-only"] || !values.notes,
  });
  console.log("Vault:", result.root);
  console.log(".obsidian/app.json:", JSON.stringify(result.settings, null, 2));
  console.log(
    "Scanned " + result.found + " notes. Wrote " + result.written + " drafts."
  );
  console.log(
    "Review docs/reference/import-report.md for the per-note inventory."
  );
  if (result.failures.length) {
    console.error(
      result.failures.length + " notes need fidelity review. See the report."
    );
    process.exitCode = 1;
  }
}
