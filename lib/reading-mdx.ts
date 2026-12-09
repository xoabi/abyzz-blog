import { createProcessor, evaluate } from "@mdx-js/mdx";
import type { Root, RootContent } from "mdast";
import { cache } from "react";
import * as runtime from "react/jsx-runtime";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";
import { safeReadingMarkdown } from "./reading-markdown.ts";

const readingParser = createProcessor({ format: "md" });

export function getEntryLayout(source: string) {
  const { children } = readingParser.parse(source) as Root;
  const firstParagraph = children.find((node) => node.type === "paragraph");
  const plain = (node: RootContent): string => {
    if (node.type === "text" || node.type === "inlineCode") return node.value;
    return "children" in node
      ? node.children.map((child) => plain(child)).join("")
      : "";
  };
  const text = firstParagraph ? plain(firstParagraph).trim() : "";
  const ids = new Set<string>();
  const headings = children.flatMap((node) => {
    if (node.type !== "heading" || node.depth < 2) return [];
    const title = plain(node).trim();
    const base =
      title
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-|-$/g, "") || "section-" + (ids.size + 1);
    let id = base;
    for (let suffix = 2; ids.has(id); suffix++) id = base + "-" + suffix;
    ids.add(id);
    return [{ id, title, level: "H" + node.depth }];
  });
  return {
    headings,
    dropInitial:
      /^\p{L}/u.test(text) &&
      text.length >= 240 &&
      text.split(/\s+/).length >= 24,
  };
}

export const evaluateReadingMdx = cache(
  (source: string, baseUrl: string, format: "md" | "mdx" = "mdx") => {
    return evaluate(source, {
      ...runtime,
      baseUrl,
      format,
      ...(format === "md"
        ? { remarkPlugins: [remarkGfm, safeReadingMarkdown] }
        : {}),
      rehypePlugins: [rehypeHighlight],
    });
  }
);
