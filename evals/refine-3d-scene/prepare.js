// Make the folder a test agent works in. Run from the project root:
//   node evals/refine-3d-scene/prepare.js <new folder> [skill folder]
// Leave out the skill folder for a baseline run. The copy omits every file that
// gives away the answers, and has no link back to this project.
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
const [target, skill] = process.argv.slice(2);
if (!target) throw Error("Name a new folder for the test");
const out = resolve(target);
if (out.startsWith(resolve(".") + "/"))
  throw Error("Use a folder outside the project, so the answers stay hidden");
await mkdir(out); // Fails if it exists, so runs never share a folder.
for (const name of ["src", "docs", "tests", "references", "AGENTS.md"])
  await cp(name, join(out, name), { recursive: true });
await rm(join(out, "docs/fidelity-techniques.md"));
for (const name of ["README.md", "docs/README.md"]) {
  const lines = (await readFile(name, "utf8")).split("\n");
  await writeFile(
    join(out, name),
    lines
      .filter((l) => !/plans\/|fidelity-techniques|refine-3d-scene/.test(l))
      .join("\n"),
  );
}
if (skill) {
  const to = join(out, ".agents/skills/refine-3d-scene");
  await cp(skill, to, { recursive: true });
}
// One picture per preset, so every run judges the same views.
const chrome =
  process.env.CHROME ??
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const views = ["entry", "guitar", "tv", "low", "hall"];
const page = await readFile("src/index.html", "utf8");
await mkdir(join(out, "captures"));
for (const [i, view] of views.entries()) {
  const { outputFiles } = await build({
    entryPoints: ["src/room.js"],
    bundle: true,
    write: false,
    format: "iife",
    loader: { ".jpg": "dataurl", ".webp": "dataurl", ".bin": "binary" },
    plugins: [
      {
        name: "start-view",
        setup: (b) =>
          b.onLoad({ filter: /src\/room\.js$/ }, async ({ path }) => {
            const code = await readFile(path, "utf8");
            const contents = code.replace(
              "\njump(0);",
              `\njump(${i});document.body.classList.add("hide");`,
            );
            if (contents === code) throw Error("Could not set the start view");
            return { contents, loader: "js" };
          }),
      },
    ],
  });
  const html = join(out, "captures", view + ".html");
  await writeFile(
    html,
    page.replace(
      '<script src="app.js"></script>',
      () => "<script>" + outputFiles[0].text + "</script>",
    ),
  );
  execFileSync(
    chrome,
    [
      "--headless=new",
      "--hide-scrollbars",
      "--window-size=1280,800",
      "--virtual-time-budget=15000",
      "--user-data-dir=" + join(out, "captures/profile"),
      "--screenshot=" + join(out, "captures", view + ".png"),
      "file://" + html,
    ],
    { stdio: "ignore" },
  );
  await rm(html);
}
await rm(join(out, "captures/profile"), { recursive: true, force: true });
console.log("Ready: " + out);
