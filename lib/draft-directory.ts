import path from "node:path";

export function draftDirectory() {
  const fixture = process.env.ABYZZ_DRAFT_FIXTURE_DIRECTORY;
  return process.env.ABYZZ_DRAFT_FIXTURE === "1" && fixture
    ? fixture
    : path.join(process.cwd(), "content", "_drafts");
}
