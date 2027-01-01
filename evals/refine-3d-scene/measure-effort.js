// Show where each run spent its effort, from the logs run-edits.js saves:
//   node evals/refine-3d-scene/measure-effort.js <runs folder> [--list]
// "Tools" is the share of everything an agent typed into its commands that went
// into helper scripts of a kind the skill covers. Scripts are sorted
// by what they contain, so read --list before trusting a surprising number.
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
const [folder, list] = process.argv.slice(2);
// The first match wins. Changes to the project itself match none of these.
const KINDS = {
  browser:
    /remote-debugging|webSocketDebugger|captureScreenshot|(cdp|chrome|shot|shoot|walk|build)\.mjs|playwright/i,
  camera: /focal|fit2?\.mjs|poses\.json|\bhit\(|\bhh\(|Ayaw/i,
  pattern: /homograph|rectif/i,
  light: /unwrapUVs|charts/i,
  cloth: /import bpy|typical point moved|substeps/i,
};
const scripts = (command) =>
  [
    ...command.matchAll(/^(.*)<<-?\s*['"]?(\w+)['"]?(.*)\n([\s\S]*?)\n\2$/gm),
  ].map(([, before, , after, body]) => ({ target: before + after, body }));
for (const file of (await readdir(folder)).sort()) {
  if (!file.endsWith(".jsonl")) continue;
  const events = (await readFile(join(folder, file), "utf8"))
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line)),
    end = events.findLast((e) => e.type === "result"),
    blocks = events
      .filter((e) => e.type === "assistant" || e.type === "user")
      .flatMap((e) =>
        Array.isArray(e.message.content) ? e.message.content : [],
      ),
    calls = blocks.filter((b) => b.type === "tool_use"),
    failed = blocks.filter((b) => b.type === "tool_result" && b.is_error),
    typed = calls.reduce((sum, c) => sum + JSON.stringify(c.input).length, 0),
    spent = Object.fromEntries(Object.keys(KINDS).map((kind) => [kind, 0])),
    name = file.replace(".jsonl", "");
  let supplied = 0;
  for (const { input } of calls) {
    const command = input.command ?? "",
      whole = input.content
        ? [{ target: input.file_path, body: input.content }]
        : [];
    if (/skills\/[\w-]+\/scripts\//.test(command)) supplied++;
    for (const { target, body } of [...scripts(command), ...whole]) {
      // Patches to the project are the work itself, not a helper.
      const work =
        /(src|tests)\//.test(target) ||
        /open\(['"](src|tests)|p=['"]src|README/.test(body);
      const kind =
        !work && Object.keys(KINDS).find((k) => KINDS[k].test(target + body));
      if (kind) spent[kind] += body.length;
      if (list)
        console.log(
          [name, body.length, kind || (work ? "work" : "other")].join(" "),
          target.slice(-45),
        );
    }
  }
  const share = (n) => Math.round((100 * n) / typed) + "%",
    tools = Object.values(spent).reduce((a, b) => a + b);
  console.log(
    [
      name,
      `tools ${share(tools)}`,
      ...Object.entries(spent).map(([kind, n]) => `${kind} ${share(n)}`),
      `skill scripts used ${supplied}`,
      `failed calls ${failed.length}`,
      `calls ${calls.length}`,
      end ? `${(end.duration_ms / 60_000).toFixed(0)} min` : "UNFINISHED",
      `${((end?.usage.output_tokens ?? 0) / 1000).toFixed(0)}k tokens written`,
      `$${end?.total_cost_usd?.toFixed(2)}`,
    ].join(", "),
  );
}
