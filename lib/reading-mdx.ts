import { evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import rehypeHighlight from "rehype-highlight";

export function evaluateReadingMdx(source: string, baseUrl: string) {
  return evaluate(source, {
    ...runtime,
    baseUrl,
    rehypePlugins: [rehypeHighlight],
  });
}
