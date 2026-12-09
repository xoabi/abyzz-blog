import { writeFile } from "node:fs/promises";
import { getMembers, membersFile, validateMembers } from "../lib/members.ts";

const args = process.argv.slice(2);
if (args.length !== 3) {
  console.error('Usage: npm run new:member -- "Name" https://site "tagline"');
  process.exit(1);
}

try {
  const [name, url, tagline] = args;
  const members = await getMembers();
  const id = String(
    Math.max(...members.map((member) => Number(member.id))) + 1
  ).padStart(3, "0");
  const added = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const next = validateMembers([...members, { id, name, url, tagline, added }]);
  await writeFile(membersFile, JSON.stringify(next, null, 2) + "\n", "utf8");
  console.log("Added Lab Member " + id);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
