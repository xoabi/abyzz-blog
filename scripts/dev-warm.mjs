import { spawn } from "node:child_process";
import { readdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { createConnection } from "node:net";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { parseArgs } from "node:util";
import { getAllArchiveEntries } from "../lib/archive.ts";
import {
  attractorFieldHref,
  getAttractorFields,
} from "../lib/attractor-fields.ts";
import { getAllOperations } from "../lib/operations.ts";

const require = createRequire(import.meta.url);
const { values } = parseArgs({
  options: {
    port: { type: "string", short: "p", default: process.env.PORT ?? "3000" },
  },
});
const port = Number(values.port);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("Choose a port between 1 and 65535 with --port.");
}
const origin = "http://127.0.0.1:" + port;

async function listPages(directory, url = "") {
  const contents = await readdir(directory, { withFileTypes: true });
  const pages = contents.some((entry) => /^page\.[jt]sx?$/.test(entry.name))
    ? [url || "/"]
    : [];
  for (const entry of contents) {
    if (!entry.isDirectory() || /^[\[@_]/.test(entry.name)) continue;
    const segment = entry.name.startsWith("(") ? "" : "/" + entry.name;
    pages.push(
      ...(await listPages(join(directory, entry.name), url + segment))
    );
  }
  return pages;
}

function listening() {
  return new Promise((resolve) => {
    const socket = createConnection({ host: "127.0.0.1", port });
    socket.setTimeout(1000);
    function finish(isListening) {
      socket.destroy();
      resolve(isListening);
    }
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
  });
}

process.env.NODE_ENV = "development";
const [pages, notes, operations] = await Promise.all([
  listPages("app"),
  getAllArchiveEntries(),
  getAllOperations(),
]);
const entries = [
  ...notes.map(({ slug }) => "/archive/" + encodeURIComponent(slug)),
  ...operations.map(({ slug }) => "/operations/" + encodeURIComponent(slug)),
];
const tags = [...notes, ...operations].flatMap(({ tags }) =>
  getAttractorFields(tags).map(({ slug }) => attractorFieldHref(slug))
);
const routes = new Set([
  ...pages,
  ...entries,
  ...tags,
  "/robots.txt",
  "/sitemap.xml",
  "/apple-icon.png",
  "/missing-warmup",
]);

if (await listening()) throw new Error("Port " + port + " is already in use.");
const server = spawn(
  process.execPath,
  [require.resolve("next/dist/bin/next"), "dev", "--port", String(port)],
  { stdio: "inherit" }
);
const exited = new Promise((resolve, reject) => {
  server.once("error", reject);
  server.once("close", (code) => resolve(code ?? 0));
});
const stop = () => server.kill();
process.once("SIGINT", stop);
process.once("SIGTERM", stop);

async function warm(signal) {
  for (let elapsed = 0; !(await listening()); elapsed += 250) {
    if (elapsed >= 60_000)
      throw new Error("Next.js did not start within one minute.");
    await delay(250, undefined, { signal });
  }
  let failed = 0;
  for (const route of routes) {
    try {
      const response = await fetch(new URL(route, origin), {
        signal: AbortSignal.any([signal, AbortSignal.timeout(90_000)]),
      });
      await response.arrayBuffer();
      const status = route === "/missing-warmup" ? 404 : 200;
      if (response.status !== status)
        throw new Error("HTTP " + response.status);
    } catch (error) {
      if (signal.aborted) return;
      failed++;
      console.error("Could not warm " + route, error);
    }
  }
  console.log(
    "Warmed " + (routes.size - failed) + " of " + routes.size + " routes."
  );
}

const warmup = new AbortController();
async function run() {
  try {
    process.exitCode = await Promise.race([
      exited,
      warm(warmup.signal).then(() => exited),
    ]);
  } finally {
    warmup.abort();
    process.removeListener("SIGINT", stop);
    process.removeListener("SIGTERM", stop);
    if (server.exitCode === null && server.signalCode === null) stop();
  }
}

await run();
