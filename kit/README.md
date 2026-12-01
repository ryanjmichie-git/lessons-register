# kit/

The product: everything an adopter copies or runs, and nothing else.

```
bin/        check-lessons.mjs, guard-instructions.mjs, stop-verify.mjs, install-guard.mjs
test/       *.test.mjs for everything in bin/
templates/  claude/, cursor/, github/, lessons/ — files an adopter copies
```

Empty until the sprints in `specs/00-product.md` build it. Nothing here may import
or mention the dev harness (`scripts/dev/`, `evals/`, `harness/`, `specs/`); see
`docs/decisions/0001-kit-in-a-subfolder.md`.
