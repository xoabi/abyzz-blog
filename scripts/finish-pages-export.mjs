import { readFile, rm } from "node:fs/promises";
import path from "node:path";

if (process.env.CF_PAGES === "1") {
  const output = path.resolve("out");
  for (const collection of ["notes", "experiments", "projects", "tags"]) {
    const route = path.join(collection, "_empty");
    const metadata = await readFile(
      path.join(".next", "server", "app", route + ".meta"),
      "utf8"
    ).catch((error) => {
      if (error.code === "ENOENT") return null;
      throw error;
    });

    // A static host would serve the exporter's rendered 404 as a successful page.
    if (!metadata || JSON.parse(metadata).status !== 404) continue;
    const base = path.join(output, route);
    await Promise.all([
      rm(base + ".html", { force: true }),
      rm(base + ".txt", { force: true }),
      rm(base, { recursive: true, force: true }),
    ]);
  }
}
