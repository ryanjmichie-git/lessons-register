#!/usr/bin/env node
// Dev-only PreToolUse hook for THIS repo. Not part of the kit.
//
// It denies edits to any evals/**/holdout.jsonl. The holdout split is sealed, like
// the evaluation code in Karpathy's autoresearch: the agent that builds the kit
// must not shape the test it is graded on. (A permission deny rule covers this
// too, and it answers first with a generic message. This hook is the backstop if
// that rule is ever removed.)
//
// The lessons rule (lessons/team-lessons.md only on a lesson/* branch) moved to the
// kit's own guard, kit/bin/guard-instructions.mjs, which .claude/settings.json runs
// beside this hook (spec 02, AC-02.9).
//
// Everything else returns no decision, so the normal permission flow applies.
// Input: the PreToolUse JSON on stdin. Output: a deny decision as JSON, or nothing.
// On bad input it exits 0 with a note on stderr: the permission rules and the
// Stop gate still apply, and a dev hook must never lock the repo.

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Repo-relative, forward slashes, lower case on Windows. Null if outside the repo.
export function relativeTo(root, filePath, platform = process.platform) {
  const P = platform === "win32" ? path.win32 : path.posix;
  const fold = (s) => (platform === "win32" ? s.toLowerCase() : s);
  const rel = P.relative(fold(P.resolve(root)), fold(P.resolve(root, filePath)));
  if (!rel || rel.startsWith("..") || P.isAbsolute(rel)) return null;
  return rel.split(P.sep).join("/");
}

export function decideDev(rel) {
  if (rel !== null && /^evals\/.+\/holdout\.jsonl$/.test(rel)) {
    return "The holdout split is sealed. Only a person adds holdout cases, by hand. Propose new cases in evals/proposed/ instead (see evals/README.md).";
  }
  return null;
}

function main() {
  let input;
  try {
    input = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    console.error("protect-harness: could not read the hook input; no decision.");
    return;
  }
  const filePath = input && input.tool_input && (input.tool_input.file_path || input.tool_input.notebook_path);
  if (!filePath) return;
  const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  const reason = decideDev(relativeTo(root, filePath));
  if (!reason) return;
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason },
    }),
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
