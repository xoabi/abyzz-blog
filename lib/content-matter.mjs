import matter from "gray-matter";

export function parseContentMatter(raw) {
  const source = raw.replace(/^\uFEFF/, "");
  const firstLine = source.split(/\r?\n/, 1)[0];
  if (!firstLine.startsWith("---") || firstLine.startsWith("----"))
    return { data: {}, content: source };
  if (!/^---(?:[ \t]*(?:yaml|yml|json))?[ \t]*$/i.test(firstLine))
    throw new Error("Only YAML or JSON frontmatter is supported");
  if (!/\n---[ \t]*(?:\r?\n|$)/.test(source))
    return { data: {}, content: source };
  const parsed = matter(source);
  if (
    !parsed.data ||
    typeof parsed.data !== "object" ||
    Array.isArray(parsed.data)
  )
    throw new Error("Frontmatter must be an object");
  return parsed;
}
