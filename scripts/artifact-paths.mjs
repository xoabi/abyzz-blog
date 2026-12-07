import { tmpdir } from "node:os";
import { realpathSync } from "node:fs";
import { join } from "node:path";

export function browserArtifactRoot() {
  return join(realpathSync(tmpdir()), "abyzz-blog-browser-artifacts");
}
