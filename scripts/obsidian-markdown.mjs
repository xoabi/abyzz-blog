import { createProcessor } from "@mdx-js/mdx";
import remarkGfm from "remark-gfm";

const parser = createProcessor({ format: "md", remarkPlugins: [remarkGfm] });
const wordCount = (value) => value.trim().split(/\s+/).filter(Boolean).length;

export function inspectMarkdown(body) {
  const tree = parser.parse(body);
  const totals = { headings: 0, code: 0, images: 0, links: 0, words: 0 };
  const protectedRanges = [];
  const markdownLinks = [];
  function visit(node) {
    switch (node.type) {
      case "heading":
        totals.headings++;
        break;
      case "code":
        totals.code++;
      // Keep fences and inline code verbatim.
      case "inlineCode":
        protectedRanges.push(node.position);
        totals.words += wordCount(node.value);
        return;
      case "text":
        totals.words += wordCount(
          node.value
            .replace(/\[image (?:not found|ambiguous):\s*/g, "")
            .replace(/\$\$/g, "")
        );
        break;
      case "image":
      case "imageReference":
        totals.images++;
        totals.words += wordCount(node.alt ?? "");
        if (node.type === "image") markdownLinks.push(node);
        return;
      case "link":
      case "linkReference":
        totals.links++;
        if (node.type === "link") markdownLinks.push(node);
        break;
    }
    node.children?.forEach(visit);
  }
  visit(tree);
  return { tree, totals, protectedRanges, markdownLinks };
}

const label = (value) =>
  value.replace(/[\\[\]\x60*_<>]/g, "\\$&").replace(/\r?\n/g, " ");
const range = (position) => [position.start.offset, position.end.offset];
const overlaps = (start, end, [left, right]) => start < right && end > left;
const external = (value) => /^[a-z][a-z\d+.-]*:|^\/\//i.test(value);
const fragment = (value) =>
  value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
const codeSpan = (value) => {
  const mark = "\x60".repeat(
    1 +
      Math.max(
        0,
        ...Array.from(value.matchAll(/\x60+/g), (part) => part[0].length)
      )
  );
  return mark + " " + value + " " + mark;
};

export async function convertNote(
  body,
  { resolveNote, attachment, auditOnly }
) {
  const { protectedRanges, markdownLinks } = inspectMarkdown(body);
  const blocked = protectedRanges.map(range);
  const edits = [];
  const images = [];
  const diagnostics = [];
  let acknowledgedLinks = 0;
  let acknowledgedImages = 0;
  let wikiLinks = 0;
  let wikiImages = 0;
  const add = (start, end, value) => edits.push({ start, end, value });
  const comments = /%%[\s\S]*?%%/g;
  for (const match of body.matchAll(comments)) {
    const end = match.index + match[0].length;
    if (blocked.some((item) => overlaps(match.index, end, item))) continue;
    blocked.push([match.index, end]);
    add(match.index, end, "");
  }
  for (const match of body.matchAll(/^\$\$[ \t]*\n([\s\S]*?)\n\$\$[ \t]*$/gm)) {
    const end = match.index + match[0].length;
    if (blocked.some((item) => overlaps(match.index, end, item))) continue;
    blocked.push([match.index, end]);
    add(
      match.index,
      end,
      match[1]
        .split("\n")
        .map((line) => (line.trim() ? codeSpan(line) : ""))
        .join("\n")
    );
  }
  async function asset(target, alt, width, markdown, position, image) {
    const result = await attachment(target, markdown, image);
    if (image) images.push({ target, ...result });
    if (result.status !== "found") {
      if (image) acknowledgedImages++;
      else acknowledgedLinks++;
      const detail = result.status === "ambiguous" ? "ambiguous" : "not found";
      diagnostics.push({
        target,
        status: result.status,
        image,
        line: position?.start.line,
      });
      return label(
        image
          ? "[image " + detail + ": " + target + "]"
          : alt || "[attachment " + detail + ": " + target + "]"
      );
    }
    const caption = label(alt || result.alt);
    if (!image) return "[" + caption + "](" + result.url + ")";
    const displayWidth = width ? Math.min(width, result.width) : result.width;
    const displayHeight = Math.max(
      1,
      Math.round((result.height * displayWidth) / result.width)
    );
    return (
      "![" +
      caption +
      "](" +
      result.url +
      ' "obsidian-image:' +
      displayWidth +
      "x" +
      displayHeight +
      '")'
    );
  }
  for (const match of body.matchAll(/(?<!\\)(!?)\[\[([^\]\n]+)\]\]/g)) {
    const start = match.index;
    const end = start + match[0].length;
    if (blocked.some((item) => overlaps(start, end, item))) continue;
    const [name, alias] = match[2].split("|", 2).map((part) => part.trim());
    const [target, anchor] = name.split("#", 2);
    const note = resolveNote(target);
    const suffix = anchor ? "#" + encodeURIComponent(fragment(anchor)) : "";
    const display = label(
      alias || (target ? note?.title || target : anchor || name)
    );
    if (note || !target || !match[1] || /\.md$/i.test(target)) {
      wikiLinks++;
      if (!note && target) {
        acknowledgedLinks++;
        diagnostics.push({ target, status: "unresolved note" });
      }
      add(
        start,
        end,
        note || !target
          ? "[" +
              display +
              "](" +
              (note ? "/experiments/" + note.slug : "") +
              suffix +
              ")"
          : display
      );
    } else {
      const image = /\.(?:png|jpe?g|webp|gif|avif|tiff?|bmp)$/i.test(target);
      if (image) wikiImages++;
      else wikiLinks++;
      const sized = /^\d{1,4}(?:x\d{1,4})?$/.test(alias ?? "");
      const width = sized ? Number.parseInt(alias, 10) : 0;
      add(
        start,
        end,
        await asset(target, sized ? "" : alias, width, false, null, image)
      );
    }
    blocked.push([start, end]);
  }
  for (const node of markdownLinks) {
    const [start, end] = range(node.position);
    if (blocked.some((item) => overlaps(start, end, item))) continue;
    if (node.type === "image") {
      add(
        start,
        end,
        await asset(node.url, node.alt, 0, true, node.position, true)
      );
    } else if (!external(node.url) && /\.md(?:#.*)?$/i.test(node.url)) {
      const [target, anchor] = node.url.split("#", 2);
      const note = resolveNote(target, true);
      if (!note) {
        diagnostics.push({
          target,
          status: "unresolved note",
          line: node.position.start.line,
        });
        continue;
      }
      const text =
        body.slice(start, end).match(/^\[(.*?)\]/s)?.[1] ?? label(note.title);
      const suffix = anchor ? "#" + encodeURIComponent(fragment(anchor)) : "";
      add(start, end, "[" + text + "](/experiments/" + note.slug + suffix + ")");
    }
  }
  for (const match of body.matchAll(/(?<![\w$\\])\$([^$\n]+)\$(?![\w$])/g)) {
    const end = match.index + match[0].length;
    if (
      blocked.some((item) => overlaps(match.index, end, item)) ||
      edits.some(({ start, end: right }) =>
        overlaps(match.index, end, [start, right])
      )
    )
      continue;
    add(match.index, end, codeSpan(match[1]));
  }
  let output = "";
  let cursor = 0;
  for (const { start, end, value } of edits.sort((a, b) => a.start - b.start)) {
    if (start < cursor) throw new Error("Overlapping Markdown conversions.");
    output += body.slice(cursor, start) + value;
    cursor = end;
  }
  output += body.slice(cursor);
  const source = inspectMarkdown(body).totals;
  source.images += wikiImages;
  source.links += wikiLinks;
  const converted = inspectMarkdown(output).totals;
  const fidelity =
    source.headings === converted.headings &&
    source.code === converted.code &&
    source.images === converted.images + acknowledgedImages &&
    source.links === converted.links + acknowledgedLinks &&
    Math.abs(source.words - converted.words) <=
      Math.max(1, source.words * 0.05);
  return {
    output: auditOnly ? undefined : output,
    source,
    converted,
    fidelity,
    diagnostics,
    images,
  };
}
