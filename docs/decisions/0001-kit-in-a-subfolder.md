# 0001 — The product lives in kit/, the dev harness at the root

Date: 2026-12-01. Status: accepted.

## Context

This repo does two jobs: it is the kit people copy, and it is the harness that
builds and measures the kit (specs, evals, agents, hooks). The kit ships Claude
Code settings and a skill. If those lived in this repo's own `.claude/`, they would
run while the kit is half-built, and adopters would copy dev-only agents along with
the kit.

## Decision

Everything an adopter copies or runs lives in `kit/` (`bin/`, `test/`, `templates/`).
The kit's Claude Code files are templates under `kit/templates/claude/`, not a live
`.claude/` folder. The harness lives at the root. This repo starts using a kit
piece only when that piece passes its evals (AC-02.9, AC-03.3).

## Why

Adopters get one folder with nothing extra. The dev harness can be strict (holdout
deny, ask on specs) without that strictness shipping. Dogfooding happens on purpose,
one piece at a time.

## Alternatives considered

- Kit at the root, harness in a subfolder: adopters would see `kit/`-like files mixed
  with `evals/` and `specs/`, and the kit's live hooks would fire during the build.
- Two repos: the build history and the evidence would live apart from the product.

## How we know

AC-00.1: a test fails if `kit/` mentions `scripts/dev/`, `evals/`, `harness/` or `specs/`.
