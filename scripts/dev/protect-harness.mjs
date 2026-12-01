#!/usr/bin/env node
// Dev-only PreToolUse hook for THIS repo. Not part of the kit.
//
// It does the two things the permission rules in .claude/settings.json cannot:
// - Deny edits to lessons/team-lessons.md unless the current branch is lesson/*.
//   Permission rules cannot see the branch.
// - Deny edits to any evals/**/holdout.jsonl. The holdout split is sealed, like
//   the evaluation code in Karpathy's autoresearch: the agent that builds the kit
//   must not shape the test it is graded on. (A permission deny rule covers this
//   too, and it answers first with a generic message. This branch is the backstop
//   if that rule is ever removed.)
//
// Everything else returns no decision, so the normal permission flow applies.
// The kit's own guard (specs/02-guard-hook.md) is the full version of this idea.
// When it passes its evals, it can replace this file (spec 02, AC-02.9).
//
// Input: the PreToolUse JSON on stdin. Output: a deny decision as JSON, or nothing.
// On bad input it exits 0 with a note on stderr: the permission rules and the
// Stop gate still apply, and a dev hook must never lock the repo.

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const LESSONS = "lessons/team-lessons.md";

// Repo-relative, forward slashes, lower case on Windows. Null if outside the repo.
export function relativeTo(root, filePath, platform = process.platform) {
  const P = platform === "win32" ? path.win32 : path.posix;
  const fold = (s) => (platform === "win32" ? s.toLowerCase() : s);
  const rel = P.relative(fold(P.resolve(root)), fold(P.resolve(root, filePath)));
  if (!rel || rel.startsWith("..") || P.isAbsolute(rel)) return null;
  return rel.split(P.sep).join("/");
}

export function decideDev(rel, branch) {
  if (rel === null) return null;
  if (rel === LESSONS && !String(branch || "").startsWith("lesson/")) {
    return `${LESSONS} changes only on a lesson/* branch, through a pull request a person approves. Propose the lesson in your report instead (see CLAUDE.md, Lessons).`;
  }
  if (/^evals\/.+\/holdout\.jsonl$/.test(rel)) {
    return "The holdout split is sealed. Only a person adds holdout cases, by hand. Propose new cases in evals/proposed/ instead (see evals/README.md).";
  }
  return null;
}

function currentBranch(root) {
  const r = spawnSync("git", ["branch", "--show-current"], { cwd: root, encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : "";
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
  const rel = relativeTo(root, filePath);
  const reason = decideDev(rel, rel === LESSONS ? currentBranch(root) : "");
  if (!reason) return;
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason },
    }),
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
