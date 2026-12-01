#!/usr/bin/env node
// Lints the dev harness, so a broken agent, command, spec or eval file fails
// `npm run verify` instead of failing quietly later. Checks:
//  1. CLAUDE.md: at most 200 lines (the Claude Code docs target), and every
//     @import line points at a file that exists.
//  2. .claude/settings.json parses, and every script a hook runs exists.
//  3. Agents: frontmatter name matches the file name; description is set.
//  4. Commands: frontmatter description is set.
//  5. Specs NN-*.md: have Requirements and Acceptance criteria sections; every
//     AC ID is AC-NN.n for its own spec and unique. success-criteria.md and
//     evals cite only AC IDs that exist.
//  6. Eval cases: valid JSON, required fields, IDs unique across splits, every
//     decision present in each dev split, no case in both dev and holdout.
//  7. evals/gate.json lists only known suites.
//
// Usage: node scripts/dev/check-harness.mjs [root]   Exit 1 on any problem.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), "..", ".."));
const problems = [];
const read = (rel) => readFileSync(path.join(root, rel), "utf8");
const exists = (rel) => existsSync(path.join(root, rel));
const list = (rel, ext) => (exists(rel) ? readdirSync(path.join(root, rel)).filter((f) => f.endsWith(ext)).sort() : []);

function frontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const out = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (kv) out[kv[1]] = kv[2].trim();
  }
  return out;
}

// 1. CLAUDE.md
if (!exists("CLAUDE.md")) problems.push("CLAUDE.md is missing");
else {
  const lines = read("CLAUDE.md").split(/\r?\n/);
  if (lines.length > 200) problems.push(`CLAUDE.md has ${lines.length} lines; keep it under 200 and move detail into commands, agents or docs`);
  for (const line of lines) {
    const m = line.match(/^@(\S+)/);
    if (m && !exists(m[1])) problems.push(`CLAUDE.md imports @${m[1]}, which does not exist`);
  }
}

// 2. settings.json and the scripts its hooks run
try {
  const settings = JSON.parse(read(".claude/settings.json"));
  for (const groups of Object.values(settings.hooks || {})) {
    for (const group of groups) {
      for (const hook of group.hooks || []) {
        for (const part of [hook.command, ...(hook.args || [])]) {
          const m = String(part || "").match(/\$\{?CLAUDE_PROJECT_DIR\}?\/(\S+?)"?$/);
          if (m && !exists(m[1])) problems.push(`.claude/settings.json: hook runs ${m[1]}, which does not exist`);
        }
      }
    }
  }
} catch (error) {
  problems.push(`.claude/settings.json: ${error.message}`);
}

// 3-4. agents and commands
for (const file of list(".claude/agents", ".md")) {
  const fm = frontmatter(read(`.claude/agents/${file}`));
  if (!fm) problems.push(`.claude/agents/${file}: no frontmatter`);
  else {
    if (fm.name !== file.replace(/\.md$/, "")) problems.push(`.claude/agents/${file}: name "${fm.name}" should match the file name`);
    if (!fm.description) problems.push(`.claude/agents/${file}: description is empty`);
  }
}
for (const file of list(".claude/commands", ".md")) {
  const fm = frontmatter(read(`.claude/commands/${file}`));
  if (!fm || !fm.description) problems.push(`.claude/commands/${file}: needs a description in frontmatter`);
}

// 5. specs and AC IDs
const acIds = new Set();
for (const file of list("specs", ".md").filter((f) => /^\d\d-/.test(f))) {
  const nn = file.slice(0, 2);
  const text = read(`specs/${file}`);
  for (const section of ["## Requirements", "## Acceptance criteria"]) {
    if (!text.includes(section)) problems.push(`specs/${file}: missing "${section}"`);
  }
  const ac = text.split("## Acceptance criteria")[1] || "";
  for (const m of ac.matchAll(/\*\*(AC-(\d\d)\.(\d+))\*\*/g)) {
    if (m[2] !== nn) problems.push(`specs/${file}: ${m[1]} should start with AC-${nn}.`);
    if (acIds.has(m[1])) problems.push(`specs/${file}: ${m[1]} is used twice`);
    acIds.add(m[1]);
  }
}
const citing = ["specs/success-criteria.md", ...["guard", "lessons"].flatMap((s) => [`evals/${s}/dev.jsonl`, `evals/${s}/holdout.jsonl`])];
for (const rel of citing.filter(exists)) {
  for (const m of read(rel).matchAll(/\bAC-\d\d\.\d+\b/g)) {
    if (!acIds.has(m[0])) problems.push(`${rel}: cites ${m[0]}, which no spec defines`);
  }
}

// 6. eval cases
const SUITES = {
  guard: { decisions: ["allow", "ask", "deny"], prefix: { dev: /^G-\d+$/, holdout: /^H-\d+$/ } },
  lessons: { decisions: ["pass", "fail"], prefix: { dev: /^L-\d+$/, holdout: /^LH-\d+$/ } },
};
for (const [suite, rule] of Object.entries(SUITES)) {
  const seen = new Map();
  const inputs = { dev: new Set(), holdout: new Set() };
  for (const split of ["dev", "holdout"]) {
    const rel = `evals/${suite}/${split}.jsonl`;
    if (!exists(rel)) {
      problems.push(`${rel} is missing`);
      continue;
    }
    const decisions = new Set();
    read(rel)
      .split(/\r?\n/)
      .forEach((line, i) => {
        if (!line.trim()) return;
        const where = `${rel}:${i + 1}`;
        let c;
        try {
          c = JSON.parse(line);
        } catch (error) {
          problems.push(`${where}: ${error.message}`);
          return;
        }
        if (!rule.prefix[split].test(c.id || "")) problems.push(`${where}: id "${c.id}" should match ${rule.prefix[split]}`);
        if (seen.has(c.id)) problems.push(`${where}: id ${c.id} also used in ${seen.get(c.id)}`);
        seen.set(c.id, where);
        if (!rule.decisions.includes(c.expect)) problems.push(`${where}: expect must be one of ${rule.decisions.join(", ")}`);
        if (!c.why) problems.push(`${where}: say why the case exists ("why")`);
        decisions.add(c.expect);
        const input = JSON.stringify(suite === "guard" ? c.ctx : c.steps);
        if (suite === "guard" && !(c.ctx && c.ctx.toolName && c.ctx.platform && c.ctx.cwd && c.ctx.git)) {
          problems.push(`${where}: ctx needs toolName, platform, cwd and git`);
        }
        if (suite === "lessons" && !Array.isArray(c.steps)) problems.push(`${where}: steps must be a list`);
        inputs[split].add(input);
      });
    if (split === "dev") {
      for (const d of rule.decisions) if (!decisions.has(d)) problems.push(`${rel}: no case expects "${d}"; test both sides`);
    }
  }
  for (const input of inputs.dev) if (inputs.holdout.has(input)) problems.push(`evals/${suite}: a holdout case repeats a dev case`);
}

// 7. gate
try {
  const gate = JSON.parse(read("evals/gate.json"));
  if (!Array.isArray(gate) || gate.some((s) => !(s in SUITES))) problems.push(`evals/gate.json must be a list of: ${Object.keys(SUITES).join(", ")}`);
} catch (error) {
  problems.push(`evals/gate.json: ${error.message}`);
}

if (problems.length) {
  console.log(problems.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`check-harness: ok (${acIds.size} acceptance criteria, agents, commands, specs and eval files)`);
}
