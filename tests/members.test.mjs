import test from "node:test";
import assert from "node:assert/strict";
import { validateMembers } from "../lib/members.ts";

const author = {
  id: "001",
  name: "Author",
  url: "https://author.example.test",
  tagline: "Writes about the lab.",
  added: "2026-12-09",
};
const friend = { ...author, id: "002", name: "Friend" };

test("members preserve consent order and require unique IDs and HTTPS links", () => {
  assert.deepEqual(validateMembers([author, friend]), [author, friend]);
  assert.throws(() => validateMembers([author, author]), /unique numeric ID/);
  assert.throws(
    () => validateMembers([author, { ...friend, blog: "http://site.test" }]),
    /HTTPS/
  );
  assert.throws(
    () => validateMembers([author, { ...friend, tagline: "a".repeat(141) }]),
    /140/
  );
  assert.throws(
    () => validateMembers([author, { ...friend, added: "2026-02-30" }]),
    /added date/
  );
});
