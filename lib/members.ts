import { readFile } from "node:fs/promises";
import path from "node:path";

export type LabMember = {
  id: string;
  name: string;
  url: string;
  blog?: string;
  tagline: string;
  added: string;
};

export const membersFile = path.join(process.cwd(), "content", "members.json");

export function validateMembers(value: unknown): LabMember[] {
  const fail = (reason: string): never => {
    throw new Error("content/members.json: " + reason);
  };
  if (!Array.isArray(value) || value.length === 0)
    return fail("expected a non-empty array with member 001 first");
  const ids = new Set<string>();
  const https = (value: unknown) => {
    if (typeof value !== "string" || !URL.canParse(value)) return false;
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  };
  return value.map((member: unknown, index): LabMember => {
    if (!member || typeof member !== "object")
      return fail(`entry ${index + 1} is not an object`);
    const item = member as Partial<LabMember>;
    const { id, name, url, blog, tagline, added } = item;
    if (
      typeof id !== "string" ||
      !/^\d{3,}$/.test(id) ||
      Number(id) < 1 ||
      ids.has(id)
    )
      return fail(`entry ${index + 1} must have a unique numeric ID`);
    if (index === 0 && id !== "001")
      return fail("the first entry must be member 001");
    ids.add(id);
    if (typeof name !== "string" || !name.trim())
      return fail(`member ${id} needs a name`);
    if (!url || !https(url) || (blog !== undefined && !https(blog)))
      return fail(`member ${id} needs valid HTTPS URLs`);
    if (
      typeof tagline !== "string" ||
      !tagline.trim() ||
      /[\r\n]/.test(tagline) ||
      Array.from(tagline).length > 140
    )
      return fail(
        `member ${id} needs a one-line tagline of at most 140 characters`
      );
    if (
      typeof added !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(added) ||
      !Number.isFinite(Date.parse(added)) ||
      new Date(added).toISOString().slice(0, 10) !== added
    )
      return fail(`member ${id} needs a valid added date (YYYY-MM-DD)`);
    return {
      id,
      name: name.trim(),
      url,
      ...(blog ? { blog } : {}),
      tagline: tagline.trim(),
      added,
    };
  });
}

export async function getMembers() {
  let data: unknown;
  try {
    data = JSON.parse(await readFile(membersFile, "utf8"));
  } catch (error) {
    throw new Error("Could not read content/members.json", { cause: error });
  }
  return validateMembers(data);
}
