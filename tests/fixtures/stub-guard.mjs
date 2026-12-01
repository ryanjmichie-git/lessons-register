// A deliberately naive guard used only to test the eval runner's scoring.
// It asks about any file named CLAUDE.md (case-sensitive) and allows the rest.
export function decide(ctx) {
  if (ctx.toolName === "Explode") throw new Error("boom");
  const name = String(ctx.filePath || "").split(/[\\/]/).pop();
  return { decision: name === "CLAUDE.md" ? "ask" : "allow", reason: "stub" };
}
