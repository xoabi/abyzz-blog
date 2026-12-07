import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

test("browser teardown removes passing artifacts and retains 20 failure files", async (t) => {
  const scratch = await mkdtemp(join(tmpdir(), "abyzz-test-artifacts-"));
  t.after(() => rm(scratch, { recursive: true, force: true }));
  const root = join(scratch, "abyzz-blog-browser-artifacts");
  const helper = new URL("./browser/artifacts.mjs", import.meta.url).href;
  function run(code, marker) {
    const child = spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "--eval",
        `
          import { writeFileSync } from "node:fs";
          import { join } from "node:path";
          import { browserArtifacts } from ${JSON.stringify(helper)};
          const out = browserArtifacts(${JSON.stringify(marker)});
          for (let index = 0; index < 25; index++)
            writeFileSync(join(out, String(index).padStart(2, "0") + ".txt"), "diagnostic");
          process.exitCode = ${code};
        `,
      ],
      {
        env: { ...process.env, TMPDIR: scratch, TMP: scratch, TEMP: scratch },
        encoding: "utf8",
      }
    );
    assert.equal(child.status, code, child.stderr);
  }
  run(0, "pass");
  assert.deepEqual(await readdir(root), []);
  run(1, "fail-first");
  assert.equal((await readdir(root)).length, 20);
  run(1, "fail-latest");
  const files = await readdir(root);
  assert.equal(files.length, 20);
  assert.ok(files.every((file) => file.includes("-run-fail-latest-")));
  run(0, "pass-after");
  assert.deepEqual(await readdir(root), files);
});
