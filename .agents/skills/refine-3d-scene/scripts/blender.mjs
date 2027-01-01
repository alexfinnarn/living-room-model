// Run a Blender script without a window, show its progress and notice failures.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { stat } from "node:fs/promises";

const changed = (file) =>
  stat(file).then(
    (s) => s.mtimeMs,
    () => 0,
  );
async function run(script, out, minutes = 5) {
  if (!existsSync(script)) throw Error("No such script: " + script);
  if (!(+minutes > 0)) throw Error("Not a number of minutes: " + minutes);
  const app = "/Applications/Blender.app/Contents/MacOS/Blender",
    blender = process.env.BLENDER ?? (existsSync(app) ? app : "blender"),
    before = await changed(out);
  const child = spawn(
    blender,
    [
      ...["-b", "--factory-startup", "--python-exit-code", "1"],
      ...["-P", script, "--", out],
    ],
    // Without this, Python keeps its progress to itself until the end.
    {
      stdio: ["ignore", "inherit", "inherit"],
      env: { ...process.env, PYTHONUNBUFFERED: "1" },
    },
  );
  const stop = () => child.kill("SIGKILL");
  process.once("exit", stop);
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, () => process.exit(1));
  let late = false;
  const timer = setTimeout(() => {
    late = true;
    stop();
  }, minutes * 60_000);
  const code = await new Promise((done, fail) => {
    child.once("error", () =>
      fail(Error("Set BLENDER to the path of Blender, or install it")),
    );
    child.once("close", done);
  }).finally(() => clearTimeout(timer));
  if (late)
    throw Error(
      `Stopped after ${minutes} minutes. Try a coarser mesh first, or give a longer limit`,
    );
  if (code !== 0) throw Error(`Blender stopped with ${code}`);
  if ((await changed(out)) === before)
    throw Error("Blender finished but did not write " + out);
  console.log("Saved " + out);
}
export const command = {
  about: "Run a Blender script, with progress and a time limit",
  takes: [2, 3],
  run,
  help: `scene blender - run a Blender script, with progress and a time limit

Usage: node scene.mjs blender <script.py> <out> [minutes]

Runs Blender without a window or your own settings. Fails if the script fails,
writes nothing, or takes more than 5 minutes unless you give another limit. The
script gets the output path as its last argument.

Output appears as it is printed, so have the script print its progress. Do not
pipe this through tail, which hides everything until the end.

For cloth, drape-cloth.py in the refine-3d-scene skill drops a sheet over a box.
Run it unchanged first to check that Blender works. Hanging clothes settle
sooner with: scene cloth

Set BLENDER if Blender is not found.

Example:
  node scene.mjs blender make-sheet.py sheet.json 10`,
};
