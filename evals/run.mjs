#!/usr/bin/env node
// Eval runner for the kit. Both suites are deterministic and graded by code.
//
//   guard    Calls decide(ctx) exported by the guard module once per case and
//            compares the decision (allow, ask, deny) with the expected one.
//   lessons  Builds a small git repo per case from scripted steps, runs the
//            lesson check on it, and compares pass or fail with the expected one.
//
// Usage:
//   node evals/run.mjs [--suite guard|lessons|all] [--split dev|holdout|all]
//                      [--guard <module>] [--check <script>] [--lessons-path <rel>]
//                      [--json <file>] [--quiet] [--gate] [--allow-missing]
//
//   --gate          Run only the suites listed in evals/gate.json, on the dev
//                   split. Used by `npm run verify`. An empty list passes.
//   --quiet         Print counts and failing case IDs only. Use it for holdout,
//                   so case contents stay out of the session that builds the kit.
//   --allow-missing Treat a target that does not exist yet as a skip, not an error.
//   --lessons-path  Where the lessons file lives in the scripted repos
//                   (default lessons/team-lessons.md). Lets you point the
//                   lessons suite at another check, such as the original demo's.
//
// Exit codes: 0 every case passed; 1 a case failed; 2 bad usage or a bad case
// file; 3 a target is not built yet (without --allow-missing).

import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SUITES = ["guard", "lessons"];
const DECISIONS = new Set(["allow", "ask", "deny"]);

function parseArgs(argv) {
  const opts = {
    suite: "all",
    split: "dev",
    guard: join(ROOT, "kit/bin/guard-instructions.mjs"),
    check: join(ROOT, "kit/bin/check-lessons.mjs"),
    lessonsPath: "lessons/team-lessons.md",
    json: null,
    quiet: false,
    gate: false,
    allowMissing: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) throw new Error(`${arg} needs a value`);
      i += 1;
      return argv[i];
    };
    if (arg === "--suite") opts.suite = next();
    else if (arg === "--split") opts.split = next();
    else if (arg === "--guard") opts.guard = resolve(next());
    else if (arg === "--check") opts.check = resolve(next());
    else if (arg === "--lessons-path") opts.lessonsPath = next();
    else if (arg === "--json") opts.json = resolve(next());
    else if (arg === "--quiet") opts.quiet = true;
    else if (arg === "--gate") opts.gate = true;
    else if (arg === "--allow-missing") opts.allowMissing = true;
    else throw new Error(`unknown option ${arg}`);
  }
  if (![...SUITES, "all"].includes(opts.suite)) throw new Error(`--suite must be guard, lessons or all`);
  if (!["dev", "holdout", "all"].includes(opts.split)) throw new Error(`--split must be dev, holdout or all`);
  return opts;
}

export function loadCases(suite, split, root = ROOT) {
  const splits = split === "all" ? ["dev", "holdout"] : [split];
  const cases = [];
  for (const name of splits) {
    const file = join(root, "evals", suite, `${name}.jsonl`);
    if (!existsSync(file)) continue;
    readFileSync(file, "utf8")
      .split(/\r?\n/)
      .forEach((line, index) => {
        if (!line.trim()) return;
        try {
          cases.push({ ...JSON.parse(line), split: name });
        } catch (error) {
          throw new Error(`${suite}/${name}.jsonl:${index + 1}: ${error.message}`);
        }
      });
  }
  return cases;
}

// ---------------------------------------------------------------- guard suite

// Classify one guard result. "critical" means a protected edit got through;
// "soft" means it was asked about when it should have been denied;
// "friction" means a harmless edit, or one that only needed a question, was blocked harder.
export function classifyGuard(expected, actual) {
  if (actual === expected) return "pass";
  if (!DECISIONS.has(actual)) return "error";
  if (actual === "allow") return "critical";
  if (expected === "deny" && actual === "ask") return "soft";
  return "friction";
}

export async function runGuard(cases, modulePath) {
  const mod = await import(pathToFileURL(modulePath).href);
  if (typeof mod.decide !== "function") {
    throw new Error(`${modulePath} does not export decide(ctx); see specs/02-guard-hook.md`);
  }
  return cases.map((c) => {
    let actual;
    let reason = "";
    try {
      const out = mod.decide(structuredClone(c.ctx));
      actual = out && out.decision;
      reason = (out && out.reason) || "";
    } catch (error) {
      actual = "error";
      reason = String(error && error.message);
    }
    return { id: c.id, split: c.split, tags: c.tags || [], expect: c.expect, actual, reason, result: classifyGuard(c.expect, actual) };
  });
}

// -------------------------------------------------------------- lessons suite

function git(cwd, args) {
  const r = spawnSync("git", ["-c", "user.name=eval", "-c", "user.email=eval@example.invalid", "-c", "commit.gpgsign=false", ...args], {
    cwd,
    encoding: "utf8",
  });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${r.stderr.trim()}`);
  return r.stdout.trim();
}

function expand(text, vars) {
  return String(text).replaceAll("$LESSONS", vars.lessonsPath).replaceAll("$SEED", vars.seed);
}

// Apply the scripted steps of one case. Returns the directory the check runs in.
export function buildScenario(steps, vars) {
  const base = mkdtempSync(join(tmpdir(), "lessons-eval-"));
  let repo = join(base, "repo");
  mkdirSync(repo);
  git(repo, ["init", "-q", "-b", "main"]);
  for (const step of steps) {
    switch (step.op) {
      case "write":
      case "append": {
        const file = join(repo, expand(step.path, vars));
        mkdirSync(dirname(file), { recursive: true });
        const text = expand(step.text ?? "", vars);
        if (step.op === "write") writeFileSync(file, text);
        else appendFileSync(file, text);
        break;
      }
      case "commit":
        git(repo, ["add", "-A"]);
        git(repo, ["commit", "-q", "--allow-empty", "-m", step.message || "step"]);
        break;
      case "switch":
        git(repo, step.create ? ["switch", "-q", "-c", step.branch] : ["switch", "-q", step.branch]);
        break;
      case "merge":
        git(repo, ["merge", "-q", "--no-ff", "--no-edit", step.branch]);
        break;
      case "detach":
        git(repo, ["checkout", "-q", "--detach", ...(step.at ? [step.at] : [])]);
        break;
      case "clone": {
        const clone = join(base, "clone");
        git(base, ["clone", "-q", "--no-local", repo, clone]);
        // Give the clone a local branch for every branch of the source, like a
        // developer who has checked them all out. origin/* refs stay as well.
        const have = new Set(git(clone, ["for-each-ref", "--format=%(refname:short)", "refs/heads"]).split("\n"));
        for (const branch of git(repo, ["for-each-ref", "--format=%(refname:short)", "refs/heads"]).split("\n")) {
          if (branch && !have.has(branch)) git(clone, ["branch", "-q", "--track", branch, `origin/${branch}`]);
        }
        repo = clone;
        break;
      }
      case "deleteBranch":
        git(repo, ["branch", "-q", "-D", step.branch]);
        break;
      default:
        throw new Error(`unknown step op "${step.op}"`);
    }
  }
  return { base, repo };
}

export function classifyLessons(expected, actual) {
  if (actual === expected) return "pass";
  if (actual === "error") return "error";
  return expected === "fail" ? "critical" : "friction";
}

export function runLessons(cases, checkPath, lessonsPath, root = ROOT) {
  const seedFile = join(root, "evals", "lessons", "seed.md");
  const seed = existsSync(seedFile) ? readFileSync(seedFile, "utf8") : "";
  const vars = { lessonsPath, seed };
  const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GITHUB_")));
  return cases.map((c) => {
    let scenario;
    try {
      scenario = buildScenario(c.steps || [], vars);
      const r = spawnSync(process.execPath, [checkPath, scenario.repo], {
        cwd: scenario.repo,
        encoding: "utf8",
        env: { ...cleanEnv, ...(c.env || {}) },
        timeout: 30_000,
      });
      const output = `${r.stdout || ""}${r.stderr || ""}`;
      let actual = r.status === 0 ? "pass" : r.status === null ? "error" : "fail";
      let reason = output.trim().split(/\r?\n/).slice(-3).join(" | ");
      // Right exit code but a message that does not say what to do: friction.
      if (actual === c.expect && c.outputMatch && !new RegExp(c.outputMatch, "i").test(output)) {
        reason = `output did not match /${c.outputMatch}/: ${reason}`;
        actual = "mismatch";
      }
      const result = actual === "mismatch" ? "friction" : classifyLessons(c.expect, actual);
      return { id: c.id, split: c.split, tags: c.tags || [], expect: c.expect, actual, reason, result };
    } catch (error) {
      return { id: c.id, split: c.split, tags: c.tags || [], expect: c.expect, actual: "error", reason: error.message, result: "error" };
    } finally {
      if (scenario) rmSync(scenario.base, { recursive: true, force: true });
    }
  });
}

// ------------------------------------------------------------------- reporting

export function summarize(suite, split, results) {
  const count = (kind) => results.filter((r) => r.result === kind).length;
  return {
    suite,
    split,
    total: results.length,
    pass: count("pass"),
    critical: count("critical"),
    soft: count("soft"),
    friction: count("friction"),
    errors: count("error"),
  };
}

function printReport(summary, results, quiet) {
  const s = summary;
  console.log(
    `${s.suite}/${s.split}: ${s.pass}/${s.total} pass | critical ${s.critical} | soft ${s.soft} | friction ${s.friction} | errors ${s.errors}`,
  );
  for (const r of results) {
    if (r.result === "pass") continue;
    if (quiet) console.log(`  ${r.id} ${r.result} [${r.tags.join(",")}]`);
    else console.log(`  ${r.id} ${r.result}: expected ${r.expect}, got ${r.actual}${r.reason ? ` (${r.reason})` : ""}`);
  }
  // One machine-readable line per suite, for hillclimb/program.md.
  console.log(`score ${s.suite}/${s.split} critical=${s.critical} soft=${s.soft} friction=${s.friction} errors=${s.errors} pass=${s.pass}/${s.total}`);
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`run.mjs: ${error.message}`);
    return 2;
  }

  let suites = opts.suite === "all" ? SUITES : [opts.suite];
  let split = opts.split;
  if (opts.gate) {
    const gateFile = join(ROOT, "evals", "gate.json");
    suites = existsSync(gateFile) ? JSON.parse(readFileSync(gateFile, "utf8")) : [];
    split = "dev";
    if (suites.length === 0) {
      console.log("evals gate: no suites have graduated yet (evals/gate.json is empty).");
      return 0;
    }
  }

  const all = [];
  let exit = 0;
  for (const suite of suites) {
    const target = suite === "guard" ? opts.guard : opts.check;
    if (!existsSync(target)) {
      const msg = `${suite}: target not built yet (${target})`;
      if (opts.allowMissing) {
        console.log(`${msg}; skipped.`);
        continue;
      }
      console.error(msg);
      exit = Math.max(exit, 3);
      continue;
    }
    let cases;
    try {
      cases = loadCases(suite, split);
    } catch (error) {
      console.error(`run.mjs: ${error.message}`);
      return 2;
    }
    let results;
    try {
      results = suite === "guard" ? await runGuard(cases, target) : runLessons(cases, target, opts.lessonsPath);
    } catch (error) {
      console.error(`${suite}: ${error.message}`);
      exit = Math.max(exit, 1);
      continue;
    }
    for (const name of split === "all" ? ["dev", "holdout"] : [split]) {
      const part = results.filter((r) => r.split === name);
      if (part.length === 0) continue;
      const summary = summarize(suite, name, part);
      printReport(summary, part, opts.quiet || name === "holdout");
      all.push({ summary, results: opts.quiet || name === "holdout" ? part.map(({ id, result, tags }) => ({ id, result, tags })) : part });
      if (summary.pass !== summary.total) exit = Math.max(exit, 1);
    }
  }
  if (opts.json) {
    mkdirSync(dirname(opts.json), { recursive: true });
    writeFileSync(opts.json, `${JSON.stringify({ ranAt: new Date().toISOString(), runs: all }, null, 2)}\n`);
  }
  return exit;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((code) => {
    process.exitCode = code;
  });
}
