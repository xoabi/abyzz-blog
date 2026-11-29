import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { getArchiveEntryBySlug } from "../lib/archive.ts";
import { getOperationBySlug } from "../lib/operations.ts";
import { instantScrambleValue } from "../lib/scramble-display.ts";
import { sitePages } from "../lib/site-pages.ts";
import { initializeTheme, resolveTheme } from "../lib/theme.ts";

test("retitled pages preserve their public routes", async () => {
  assert.deepEqual(sitePages, {
    home: { href: "/", label: "Home" },
    archive: { href: "/archive", label: "Lab Notes" },
    operations: { href: "/operations", label: "Experiments" },
    about: { href: "/about", label: "Lab Member 001" },
    projects: { href: "/projects", label: "Gadgets" },
    contact: { href: "/about#d-mail", label: "D-Mail" },
    profile: { href: "/license", label: "Profile" },
  });

  for (const route of Object.values(sitePages)) {
    const [pathname] = route.href.split("#");
    await access(new URL(`../app${pathname === "/" ? "" : pathname}/page.tsx`, import.meta.url));
  }
  for (const path of ["/archive/[slug]", "/operations/[slug]", "/tags/[tag]"]) {
    await access(new URL(`../app${path}/page.tsx`, import.meta.url));
  }
});

test("the MDX loaders keep the existing note and experiment slugs", async () => {
  const savedEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "development";
  try {
    const note = await getArchiveEntryBySlug("example-note");
    const experiment = await getOperationBySlug("example-operation");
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

test("pre-paint theme and hydrated resolution agree", () => {
  for (const [stored, prefersDark, expected] of [
    [null, true, "dark"],
    [null, false, "light"],
    ["system", true, "dark"],
    ["system", false, "light"],
    ["invalid", false, "light"],
    ["dark", false, "dark"],
    ["light", true, "light"],
  ]) {
    assert.equal(resolveTheme(stored, prefersDark), expected);
    const root = { dataset: {}, style: {} };
    const meta = new Map();
    runInNewContext(initializeTheme, {
      localStorage: {
        getItem: (key) => key === "abyzz:theme" ? stored : null,
      },
      navigator: { connection: { saveData: true } },
      matchMedia: () => ({ matches: prefersDark }),
      getComputedStyle: () => ({
        getPropertyValue: () => ` ${root.dataset.theme === "dark" ? "#0a0a0b" : "#f4f1ea"} `,
      }),
      document: {
        documentElement: root,
        querySelector: () => ({ setAttribute: (key, value) => meta.set(key, value) }),
      },
    });
    assert.equal(root.dataset.theme, expected);
    assert.equal(root.dataset.saveData, "true");
    assert.equal(root.style.colorScheme, expected);
    assert.equal(meta.get("content"), expected === "dark" ? "#0a0a0b" : "#f4f1ea");
  }
});
