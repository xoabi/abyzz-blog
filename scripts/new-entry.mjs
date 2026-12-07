import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";

const [collection, input, ...extra] = process.argv.slice(2);
const title = input?.trim();
if (
  !["archive", "operations"].includes(collection) ||
  !title ||
  /[\r\n]/.test(title) ||
  extra.length
) {
  console.error('Usage: npm run new:entry -- <archive|operations> "<title>"');
  process.exit(1);
}
const slug = title
  .normalize("NFKD")
  .replace(/\p{M}/gu, "")
  .toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, "-")
  .replace(/^-+|-+$/g, "");
if (!slug || Buffer.byteLength(slug) > 160) {
  console.error("Choose a title that makes a short, non-empty entry slug.");
  process.exit(1);
}

const archive = collection === "archive";
const path = `content/${collection}/${slug}.mdx`;
const destination = fileURLToPath(new URL("../" + path, import.meta.url));
const frontmatter = {
  id: `${archive ? "LN" : "EX"}-${slug}`,
  title,
  date: new Date().toISOString().slice(0, 10),
  category: archive ? "Lab Notes" : "Experiments",
  ...(archive ? {} : { event: "" }),
  summary: "",
  revisions: ["A"],
  draft: true,
  tags: [],
};
try {
  await writeFile(
    destination,
    matter.stringify("\n## Overview\n", frontmatter),
    {
      flag: "wx",
    }
  );
  console.log("Created", path);
} catch (error) {
  console.error(
    error.code === "EEXIST" ? "Entry already exists: " + path : error.message
  );
  process.exitCode = 1;
}
