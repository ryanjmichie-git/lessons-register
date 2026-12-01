// A deliberately naive lesson check used only to test the eval runner.
// It fails when the lessons file contains "BAD", and passes otherwise.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
const file = join(process.argv[2] || ".", "lessons", "team-lessons.md");
if (existsSync(file) && readFileSync(file, "utf8").includes("BAD")) {
  console.log("lessons/team-lessons.md: lesson needs a source; lesson edits go on a lesson/* branch");
  process.exitCode = 1;
} else console.log("ok");
