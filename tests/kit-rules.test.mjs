// AC-00.1 and AC-00.2: kit/ stands alone. This test lives outside kit/ because it
// has to name the dev folders it looks for.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const files = readdirSync(join(root, "kit"), { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name));
const rel = (file) => relative(root, file).replaceAll("\\", "/");

// Folder references, as R0.1 writes them. Bare words such as "dev harness" are plain
// English, not a dependency, so they are allowed.
test("AC-00.1: nothing in kit/ names a dev folder", () => {
  const devFolder = /\bscripts[\\/]dev\b|\b(evals|harness|specs)[\\/]/;
  assert.deepEqual(files.filter((file) => devFolder.test(readFileSync(file, "utf8"))).map(rel), []);
});

test("AC-00.2: package.json has no dependency fields", () => {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const fields = ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies", "bundleDependencies", "bundledDependencies"];
  assert.deepEqual(fields.filter((field) => field in pkg), []);
});

test("AC-00.2: every import in kit/ starts with node: or .", () => {
  const specifier = /(?:\bfrom|\bimport|\brequire)\s*\(?\s*["']([^"']+)["']/g;
  const imports = files
    .filter((file) => /\.[cm]?js$/.test(file))
    .flatMap((file) => [...readFileSync(file, "utf8").matchAll(specifier)].map((m) => `${rel(file)}: ${m[1]}`));
  assert.ok(imports.length > 0, "found no imports in kit/; the pattern is wrong");
  assert.deepEqual(imports.filter((line) => !/: (node:|\.)/.test(line)), []);
});
