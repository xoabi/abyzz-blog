import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import test from "node:test";
import { getNoteBySlug } from "../lib/notes.ts";
import { getExperimentBySlug } from "../lib/experiments.ts";
import { instantScrambleValue } from "../lib/scramble-display.ts";
import { sitePages } from "../lib/site-pages.ts";

test("retitled pages preserve their public routes", async () => {
  assert.deepEqual(sitePages, {
    home: { href: "/", label: "Home" },
    notes: { href: "/notes", label: "Lab Notes" },
    experiments: { href: "/experiments", label: "Experiments" },
    about: { href: "/about", label: "Lab Member 001" },
    projects: { href: "/projects", label: "Gadgets" },
    members: { href: "/members", label: "Lab Members" },
    contact: { href: "/about#d-mail", label: "D-Mail" },
    profile: { href: "/profile", label: "Profile" },
  });

  for (const route of Object.values(sitePages)) {
    const [pathname] = route.href.split("#");
    await access(new URL(`../app${pathname === "/" ? "" : pathname}/page.tsx`, import.meta.url));
  }
  for (const path of ["/notes/[slug]", "/experiments/[slug]", "/tags/[tag]"]) {
    await access(new URL(`../app${path}/page.tsx`, import.meta.url));
  }
});

test("the MDX loaders keep the existing note and experiment slugs", async () => {
  const savedEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "development";
  try {
    const note = await getNoteBySlug("example-note");
    const experiment = await getExperimentBySlug("example-operation");
    assert.equal(note?.frontmatter.title, "Windows Prefetch Notes");
    assert.equal(experiment?.frontmatter.title, "Example Operation");
  } finally {
    if (savedEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = savedEnv;
  }
});

test("useScramble settles immediately with reduced motion or zero duration", () => {
  const value = "1.048596";
  assert.equal(instantScrambleValue(value, true, 400), value);
  assert.equal(instantScrambleValue(value, false, 0), value);
  assert.equal(instantScrambleValue(value, false, 400), undefined);
});
