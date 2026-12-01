// The harness lint must pass on this repo as committed.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("check-harness passes on this repo", () => {
  const r = spawnSync(process.execPath, [join(root, "scripts", "dev", "check-harness.mjs"), root], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
