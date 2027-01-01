// Have agents change a copy of the room, two at a time:
//   node evals/refine-3d-scene/run-edits.js <new folder outside the project>
//     [--tasks stand,garments,quilt] [--runs 2] [--skill folder] [--hide folder]...
// Each run is its own Claude Code process with no plugins, connectors, memory,
// helpers or web tools, and no skill unless you give one. The prompt never
// mentions the skill. Everything a run does is saved to <name>.jsonl.
import { execFileSync, spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    tasks: { type: "string", default: "stand,garments,quilt" },
    runs: { type: "string", default: "2" },
    skill: { type: "string" },
    hide: { type: "string", multiple: true, default: [] },
  },
});
if (positionals.length !== 1) throw Error("Name one new folder");
const out = resolve(positionals[0]),
  hide = values.hide.map((path) => resolve(path)),
  skill = values.skill && resolve(values.skill);
const LIMIT = 60; // Minutes before a run is stopped and counted as unfinished.
const ENOUGH = 0.8; // Start nothing new past this share of the usage limit.
await mkdir(out);
const queue = Array.from({ length: +values.runs }, (_, i) =>
  values.tasks.split(",").map((task) => ({ task, name: `${task}-${i + 1}` })),
).flat();
const names = queue.map((run) => run.name);
let port = 5200,
  used = 0;
const denied = [
  ...[resolve("."), ...hide].map((path) => `Read(/${path}/**)`),
  // These would touch the user's own windows, programs or accounts.
  ...["open", "osascript", "pkill", "killall", "brew", "git push", "gh"].map(
    (command) => `Bash(${command} *)`,
  ),
];
async function run({ task, name }) {
  const folder = join(out, name);
  port += 10;
  execFileSync("node", [
    "evals/refine-3d-scene/prepare-project.js",
    folder,
    String(port),
    ...(skill ? [skill] : []),
  ]);
  const prompt = await readFile(
    `evals/refine-3d-scene/edits/${task}.md`,
    "utf8",
  );
  const env = { ...process.env, CLAUDE_CODE_DISABLE_AUTO_MEMORY: "1" };
  delete env.CLAUDECODE;
  const others = names
    .filter((other) => other !== name)
    .map((other) => `Read(/${join(out, other)}*/**)`);
  const started = Date.now();
  console.log("Started " + name);
  const child = spawn(
    "claude",
    [
      ...["-p", "--model", "claude-opus-5-6", "--effort", "high"],
      ...["--setting-sources", "project", "--strict-mcp-config"],
      ...(skill ? [] : ["--disable-slash-commands"]),
      "--no-session-persistence",
      ...["--permission-mode", "auto", "--output-format", "stream-json"],
      ...["--verbose", "--tools"],
      "Bash,Read,Edit,Write,Glob,Grep,TaskOutput,TaskStop" +
        (skill ? ",Skill" : ""),
      ...["--disallowedTools", ...denied, ...others, "--", prompt],
    ],
    { cwd: folder, env, stdio: ["ignore", "pipe", "pipe"] },
  );
  const log = createWriteStream(join(out, name + ".jsonl"));
  child.stdout.pipe(log);
  child.stderr.pipe(createWriteStream(join(out, name + ".err")));
  child.stdout.on("data", (text) => {
    const share = /"five_hour":\{"utilization":([\d.]+)/.exec(text);
    if (share) used = +share[1];
  });
  const timer = setTimeout(() => child.kill(), LIMIT * 60_000);
  const code = await new Promise((done) => child.on("close", done));
  clearTimeout(timer);
  const minutes = ((Date.now() - started) / 60_000).toFixed(1);
  console.log(`${name}: exit ${code}, ${minutes} min, ${used} of limit used`);
}
async function worker() {
  while (queue.length) {
    if (used > ENOUGH) return console.log("Paused before " + queue[0].name);
    await run(queue.shift());
  }
}
await Promise.all([worker(), worker()]);
