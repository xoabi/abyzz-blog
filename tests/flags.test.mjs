import assert from "node:assert/strict";
import test from "node:test";
import {
  FLAG_SHAPE,
  flagSafeMetadata,
  flagValues,
  scrubFlags,
} from "../lib/flags.ts";
import {
  challengeFromTitle,
  controlledTags,
  parseWriteupHeader,
  writeupField,
  writeupSummary,
} from "../lib/writeup-fields.ts";
import { createMetadata } from "../lib/metadata.ts";

const formed = "DEMO_CTF{example_value}";
const literal = "invented/answer+marker";

test("flags stay in the opened body and are scrubbed from nested metadata", () => {
  const body = "Flag: " + literal + "\n\nExample " + formed;
  const data = {
    title: formed,
    summary: "Example " + literal,
    tags: [formed, "catalogue"],
    flag: literal,
  };
  assert.deepEqual(flagValues(body), [literal]);
  assert.deepEqual(flagValues("**Flag:** " + literal + " **Points:** 20"), [
    literal,
  ]);
  const projected = flagSafeMetadata(data, body);
  assert.equal(projected.title, "[flag removed]");
  assert.equal(projected.summary, "Example [flag removed]");
  assert.deepEqual(projected.tags, ["[flag removed]", "catalogue"]);
  assert.equal(Object.hasOwn(projected, "flag"), false);
  assert.equal(body.includes(formed) && body.includes(literal), true);
  assert.equal(FLAG_SHAPE.test(scrubFlags("Sample " + formed)), false);
});

test("a compact heading block yields safe structured fields and ranked controlled tags", () => {
  const source =
    "# Archive topic\n\n**Category:** Reverse engineering   Difficulty: Easy\n" +
    "Vulnerability: An invented catalogue mismatch\nObjective: Describe the label\nFlag: " +
    literal +
    "\nAn unrelated opening paragraph. Example: JSON Web Token, Base64, SHA256.";
  const header = parseWriteupHeader(source);
  assert.deepEqual(header, {
    category: "Reverse engineering",
    difficulty: "Easy",
    vulnerability: "An invented catalogue mismatch",
    objective: "Describe the label",
    flag: literal,
  });
  const field = writeupField(header.category);
  assert.equal(field, "reversing");
  assert.deepEqual(challengeFromTitle("Archive topic rev 3"), {
    track: "reversing",
    challengeNumber: 3,
  });
  assert.equal(
    writeupSummary({ ...header, field }, [literal]),
    "An invented catalogue mismatch"
  );
  assert.equal(
    writeupSummary({ field, event: "Synthetic Event" }),
    "Synthetic Event writeup, reversing"
  );
  assert.deepEqual(
    controlledTags(source, {
      jwt: ["json web token"],
      base64: [],
      hashing: ["sha256"],
    }),
    ["jwt", "base64", "hashing"]
  );
  const meta = createMetadata({
    title: formed,
    description: "Summary " + formed,
    path: "/experiments/synthetic",
  });
  assert.equal(meta.title, "[flag removed]");
  assert.equal(meta.description, "Summary [flag removed]");
  assert.equal(meta.openGraph.description, "Summary [flag removed]");
});
