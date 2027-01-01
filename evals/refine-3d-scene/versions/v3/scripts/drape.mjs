// Run a Blender script without a window, and notice when it fails.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { stat } from "node:fs/promises";

const changed = (file) =>
  stat(file).then(
    (s) => s.mtimeMs,
    () => 0,
  );
async function run(script, out) {
  if (!existsSync(script)) throw Error("No such script: " + script);
  const app = "/Applications/Blender.app/Contents/MacOS/Blender",
    blender = process.env.BLENDER ?? (existsSync(app) ? app : "blender"),
    before = await changed(out);
  const child = spawn(
    blender,
    [
      ...["-b", "--factory-startup", "--python-exit-code", "1"],
      ...["-P", script, "--", out],
    ],
    { stdio: ["ignore", "pipe", "pipe"] },
  );
  let said = "";
  for (const stream of [child.stdout, child.stderr])
    stream.on("data", (part) => (said += part));
  const code = await new Promise((done, fail) => {
    child.once("error", () =>
      fail(Error("Set BLENDER to the path of Blender, or install it")),
    );
    child.once("close", done);
  });
  const end = said.trim().split("\n").slice(-15).join("\n");
  if (code !== 0) throw Error(`Blender stopped with ${code}\n${end}`);
  if ((await changed(out)) === before)
    throw Error(`Blender finished but did not write ${out}\n${end}`);
  console.log(`${end}\nSaved ${out}`);
}
export const command = {
  about: "Run a Blender cloth script and save the settled shape",
  takes: [2],
  run,
  help: `scene drape - run a Blender cloth script and save the settled shape

Usage: node scene.mjs drape <script.py> <out.json>

Runs Blender without a window or your own settings, and fails if the script
fails or writes nothing. The script gets the output path as its last argument.

Start from a copy of drape-cloth.py in the refine-3d-scene skill, which drops a
sheet over a box. Run it unchanged first to check that Blender works.

Set BLENDER if Blender is not found.

Example:
  node scene.mjs drape sheet.py sheet.json`,
};
