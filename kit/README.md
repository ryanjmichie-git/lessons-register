# kit/

The product: everything an adopter copies or runs, and nothing else.

```
bin/        check-lessons.mjs, guard-instructions.mjs, stop-verify.mjs, install-guard.mjs
test/       *.test.mjs for everything in bin/
templates/  claude/, cursor/, github/, lessons/ — files an adopter copies
```

Built one sprint at a time, in the order the product spec sets. Nothing here may
import or mention the repo's dev harness; see `docs/decisions/0001-kit-in-a-subfolder.md`.
