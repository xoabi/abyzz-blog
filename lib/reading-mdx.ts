import { evaluate } from "@mdx-js/mdx";
import { cache } from "react";
import * as runtime from "react/jsx-runtime";
import rehypeHighlight from "rehype-highlight";

export const evaluateReadingMdx = cache((source: string, baseUrl: string) => {
  return evaluate(source, {
    ...runtime,
    baseUrl,
    rehypePlugins: [rehypeHighlight],
  });
});
