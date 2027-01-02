#!/usr/bin/env node
// One command for the skill's tools. Start with: node scene.mjs help
import { readFile } from "node:fs/promises";
import { text } from "node:stream/consumers";
import { closePages, shoot, wait, walk } from "./look.mjs";
import { command as blender } from "./blender.mjs";
import { command as cloth } from "./cloth.mjs";
import { command as flatten } from "./flatten-photo.mjs";
import { command as measure } from "./measure-photo.mjs";
import { command as share } from "./screen-share.mjs";
import { command as straighten } from "./straighten-photo.mjs";
import { command as frames } from "./video-frames.mjs";
import { topic as pieces } from "./light-pieces.mjs";

const commands = {
  shoot,
  walk,
  wait,
  frames,
  measure,
  flatten,
  share,
  straighten,
  cloth,
  blender,
};
const topics = { pieces };
const list = (entries) =>
  Object.entries(entries)
    .map(([name, { about }]) => `  ${name.padEnd(12)}${about}`)
    .join("\n");
const overview = `scene - look at, measure and check a 3D web scene

Usage: node scene.mjs <command> [arguments]

Commands:
${list(commands)}

Code to import, not a command:
${list(topics)}

  node scene.mjs help <name>    arguments, input format and an example

Input files are JSON. Use - to read one from standard input. Paths inside are
from the folder you run this in. Units are metres with Y up, angles are radians
and fields of view are vertical degrees, as in Three.js.

Exit status: 0 fine, 1 something failed or a check did not pass, 2 wrong usage.`;

class Usage extends Error {}
async function read(file) {
  const content = await (file === "-"
    ? text(process.stdin)
    : readFile(file, "utf8"));
  try {
    return JSON.parse(content);
  } catch (error) {
    throw Error(`${file === "-" ? "The input" : file}: ${error.message}`);
  }
}
async function main([name, ...rest]) {
  const wantsHelp = rest.some((arg) => arg === "--help" || arg === "-h");
  if (!name || ["help", "--help", "-h"].includes(name)) {
    const about = rest.find((arg) => !arg.startsWith("-"));
    if (!about) return console.log(overview);
    const found = commands[about] ?? topics[about];
    if (!found) throw new Usage("Nothing called " + about);
    return console.log(found.help);
  }
  const command = commands[name];
  if (wantsHelp && (command ?? topics[name]))
    return console.log((command ?? topics[name]).help);
  if (topics[name])
    throw new Usage(`${name} is code to import. See: help ${name}`);
  if (!command) throw new Usage("No command called " + name);
  // Only two dashes mark an option, because coordinates can start with one.
  const options = rest.filter((arg) => arg.startsWith("--")),
    args = rest.filter((arg) => !arg.startsWith("--")),
    json = options.includes("--json"),
    unknown = options.find((o) => o !== "--json" || !command.print);
  if (unknown) throw new Usage(`${name} has no option ${unknown}`);
  const [least, most = least] = command.takes;
  if (args.length < least || args.length > most)
    throw new Usage(`${name} got the wrong number of arguments`);
  if (command.input) args[0] = await read(args[0]);
  const result = await command.run(...args);
  if (json) console.log(JSON.stringify(result, null, 2));
  else command.print?.(result, args[0]);
}
try {
  await main(process.argv.slice(2));
} catch (error) {
  console.error("scene: " + error.message);
  if (error instanceof Usage) {
    const [name] = process.argv.slice(2);
    console.error(
      `Try: node scene.mjs help${commands[name] ? " " + name : ""}`,
    );
  }
  await closePages();
  // Leave at once, because a page server may still be running.
  process.exit(error instanceof Usage ? 2 : 1);
}
