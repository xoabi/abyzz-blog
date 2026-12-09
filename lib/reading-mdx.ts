import { evaluate } from "@mdx-js/mdx";
import { cache } from "react";
import * as runtime from "react/jsx-runtime";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";
import { safeReadingMarkdown } from "./reading-markdown.ts";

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
