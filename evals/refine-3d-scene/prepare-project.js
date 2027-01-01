// Make a complete, working copy of the project for an agent to change. Run from
// the project root:
//   node evals/refine-3d-scene/prepare-project.js <new folder> <bake port> [skill folder]
// The copy leaves out the plans, cases and skills. It bakes on the given port and
// develops on the next one, so two agents never reach each other's room.
import { execFileSync } from "node:child_process";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
const [target, port, skill] = process.argv.slice(2);
if (!target || !/^\d{4}$/.test(port ?? ""))
  throw Error("Name a new folder and a four-digit port");
const out = resolve(target);
if (out.startsWith(resolve(".") + "/"))
  throw Error("Use a folder outside the project, so the answers stay hidden");
await mkdir(out); // Fails if it exists, so runs never share a folder.
for (const name of [
  ...[
    "src",
    "bake",
    "cloth",
    "docs",
    "tests",
    "references",
    "node_modules",
    "dist",
  ],
  ...[
    "AGENTS.md",
    "README.md",
    "bake.js",
    "build.js",
    "drape.js",
    "preview.jpg",
  ],
  ...["package.json", "package-lock.json", ".gitignore"],
])
  await cp(name, join(out, name), { recursive: true });
// These two only make sense beside the plans and skills.
await rm(join(out, "docs/fidelity-techniques.md"));
await rm(join(out, "tests/skills.test.js"));
for (const name of ["README.md", "docs/README.md"]) {
  const lines = (await readFile(join(out, name), "utf8")).split("\n");
  const hidden = /plans\/|fidelity-techniques|[a-z]+-3d-scene/;
  const kept = lines.filter((line) => !hidden.test(line));
  await writeFile(join(out, name), kept.join("\n"));
}
const files = ["bake.js", "build.js", "README.md"];
for (const name of [...files, "docs/baking.md", "docs/editing.md"]) {
  const text = await readFile(join(out, name), "utf8");
  const next = text.replaceAll("5174", port).replaceAll("5173", +port + 1);
  await writeFile(join(out, name), next);
}
// Claude Code loads project skills from .claude, not .agents.
if (skill)
  await cp(skill, join(out, ".claude/skills/refine-3d-scene"), {
    recursive: true,
  });
const git = (...args) => execFileSync("git", ["-C", out, ...args]);
git("init", "-q", "-b", "main");
git("add", "-A");
git(
  ...["-c", "user.name=Test", "-c", "user.email=test@example.com"],
  ...["commit", "-qm", "Living room"],
);
console.log("Ready: " + out);
