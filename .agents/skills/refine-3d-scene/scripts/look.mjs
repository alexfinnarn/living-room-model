// See a web scene from chosen cameras, walk through it, or wait for a page to
// finish a long job. Uses Chrome without a window. Run through scene.mjs.
import { spawn } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const browser = () =>
  process.env.CHROME ??
  [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((path) => existsSync(path));

// Pages still open, so that a failure can close them properly.
const pages = new Set();
export async function closePages() {
  for (const close of pages) await close();
}
export async function open(url, size = [1200, 800]) {
  const chrome = browser();
  if (!chrome || !existsSync(chrome))
    throw Error("Chrome not found. Set CHROME to its path");
  const profile = await mkdtemp(join(tmpdir(), "look-"));
  const child = spawn(
    chrome,
    [
      ...["--headless=new", "--remote-debugging-port=0", "--no-first-run"],
      ...["--user-data-dir=" + profile, "--enable-unsafe-webgpu"],
      ...["--hide-scrollbars", "--mute-audio", "about:blank"],
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  // Also runs if this program ends early, so no hidden browser is left behind.
  const stop = () => {
    child.kill("SIGKILL");
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  };
  process.once("exit", stop);
  const close = async () => {
    pages.delete(close);
    const gone = new Promise((done) => child.once("exit", done));
    if (child.exitCode === null && !child.signalCode) {
      child.kill("SIGKILL");
      await gone;
    }
    // Its helpers take a moment longer to stop writing.
    await pause(200);
    process.off("exit", stop);
    stop();
  };
  pages.add(close);
  const port = await new Promise((done, fail) => {
    let text = "";
    child.stderr.on("data", (part) => {
      text += part;
      const found = /ws:\/\/[^:]+:(\d+)/.exec(text);
      if (found) done(found[1]);
    });
    child.once("error", fail);
    child.once("exit", () => fail(Error("Chrome closed: " + text)));
  });
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const socket = new WebSocket(
    tabs.find((tab) => tab.type === "page").webSocketDebuggerUrl,
  );
  await new Promise((done) => (socket.onopen = done));
  const waiting = new Map(),
    problems = [];
  let count = 0;
  socket.onmessage = ({ data }) => {
    const { id, result, error, method, params } = JSON.parse(data);
    if (id) {
      const [done, fail] = waiting.get(id);
      waiting.delete(id);
      return error ? fail(Error(error.message)) : done(result);
    }
    if (method === "Runtime.exceptionThrown") {
      const { exception, text } = params.exceptionDetails;
      problems.push(exception?.description ?? text);
    }
    if (method === "Runtime.consoleAPICalled" && params.type === "error")
      problems.push(params.args.map((a) => a.value ?? a.description).join(" "));
  };
  const send = (method, params = {}) =>
    new Promise((done, fail) => {
      waiting.set(++count, [done, fail]);
      socket.send(JSON.stringify({ id: count, method, params }));
    });
  const run = async (expression) => {
    const { result, exceptionDetails: wrong } = await send("Runtime.evaluate", {
      ...{ expression, awaitPromise: true, returnByValue: true },
    });
    if (wrong) throw Error(wrong.exception?.description ?? wrong.text);
    return result.value;
  };
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    ...{ width: size[0], height: size[1], deviceScaleFactor: 1, mobile: false },
  });
  const { errorText } = await send("Page.navigate", { url });
  if (errorText) throw Error(`Could not open ${url}: ${errorText}`);
  return {
    run,
    problems,
    // Wait for an expression to become true. The page may still be loading.
    async until(expression, seconds = 60) {
      const end = Date.now() + seconds * 1000;
      while (!(await run(expression).catch(() => false))) {
        if (Date.now() > end)
          throw Error(
            `Still waiting for: ${expression}\n${problems.join("\n")}`,
          );
        await pause(200);
      }
    },
    async hold(key, seconds) {
      const code = /^[a-z]$/i.test(key) ? "Key" + key.toUpperCase() : key;
      const press = { key, code, windowsVirtualKeyCode: key.charCodeAt(0) };
      if (key.length > 1) delete press.windowsVirtualKeyCode;
      await send("Input.dispatchKeyEvent", { type: "keyDown", ...press });
      await pause(seconds * 1000);
      await send("Input.dispatchKeyEvent", { type: "keyUp", ...press });
    },
    async shoot(file) {
      // Two frames, so that the picture shows the camera just set.
      await run(
        "new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))",
      );
      await pause(300);
      const { data } = await send("Page.captureScreenshot", { format: "png" });
      await writeFile(file, Buffer.from(data, "base64"));
    },
    close,
  };
}

// Serve the project's page with extra code at the end of its entry file.
async function serve({ entry, html, script, loader, add = "", query = "" }) {
  const page = await readFile(html, "utf8");
  // A module may wait at its top level, which the older format does not allow.
  const format = /<script[^>]*type=["']?module/i.test(page) ? "esm" : "iife";
  const esbuild = createRequire(resolve("package.json")).resolve("esbuild");
  const { build } = await import(pathToFileURL(esbuild));
  const path = resolve(entry);
  const { outputFiles } = await build({
    ...{ entryPoints: [path], bundle: true, write: false, format },
    loader,
    plugins: [
      {
        name: "add",
        setup: (b) =>
          b.onLoad({ filter: /\.[jt]sx?$/ }, async (file) =>
            file.path === path
              ? {
                  contents: (await readFile(path, "utf8")) + "\n" + add,
                  loader: path.split(".").pop(),
                }
              : undefined,
          ),
      },
    ],
  });
  const server = createServer(({ url }, res) =>
    url.split("?")[0].endsWith("/" + script)
      ? res
          .setHeader("content-type", "text/javascript")
          .end(outputFiles[0].text)
      : res.setHeader("content-type", "text/html").end(page),
  );
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  return { server, url: `http://127.0.0.1:${server.address().port}/${query}` };
}

async function scene(setup) {
  const { server, url } = setup.url ? setup : await serve(setup);
  const page = await open(url, setup.size);
  await page.until(`(${setup.ready ?? "true"}) && !!window.look`);
  return { page, close: () => page.close().finally(() => server?.close()) };
}
async function finish({ page, close }) {
  await close();
  if (!page.problems.length) return;
  console.error("The page reported errors:\n" + page.problems.join("\n"));
  process.exitCode = 1;
}
const numbers = (text, least) => {
  const list = text.split(",").map((part) => (part.trim() ? +part : NaN));
  if (list.some(Number.isNaN) || list.length < least)
    throw Error(`Expected at least ${least} numbers with commas: ${text}`);
  return list;
};
const SETUP = `look.json describes the page:
  {
    "entry": "src/main.js",       bundled with the project's own esbuild
    "html": "src/index.html",     page that loads the bundle
    "script": "app.js",           name the page loads it by
    "loader": { ".jpg": "dataurl" },
    "add": "window.look = (x, y, z, yaw, pitch, fov) => {...};
            window.where = () => [x, y, z];",
    "query": "?siding=white",     put after the address, if the page reads it
    "ready": "window.loaded",     true once everything has loaded
    "size": [1200, 800]
  }
"add" is placed after the entry file's own code, so it can reach the camera and
nothing in the project changes. To open a page that already has look and where,
give "url" in place of the first six.

A camera is x,y,z,yaw,pitch[,fov]. Any further numbers, such as roll, are passed
on to look as well. Set CHROME if Chrome is not found.`;

export const shoot = {
  about: "Take pictures from chosen cameras",
  takes: [3, Infinity],
  input: true,
  help: `scene shoot - take pictures from chosen cameras

Usage: node scene.mjs shoot <look.json> <folder> <name=camera>...

Saves <folder>/<name>.png for each camera and prints its path. Fails if the page
reports an error.

${SETUP}

Example:
  node scene.mjs shoot look.json before door=0,1.5,2,0,-0.1,60 low=1,0.4,2,0.5,0`,
  async run(setup, folder, ...shots) {
    const cameras = shots.map((shot) => {
      const [name, camera] = shot.split("=");
      if (!camera) throw Error("Write each camera as name=x,y,z,yaw,pitch");
      return [name, numbers(camera, 5)];
    });
    const view = await scene(setup);
    await mkdir(folder, { recursive: true });
    for (const [name, camera] of cameras) {
      await view.page.run(`look(${camera})`);
      const out = join(folder, name + ".png");
      await view.page.shoot(out);
      console.log(out);
    }
    await finish(view);
  },
};
export const walk = {
  about: "Hold a key, then check where the walk ended",
  takes: [5, 6],
  input: true,
  help: `scene walk - hold a key, then check where the walk ended

Usage: node scene.mjs walk <look.json> <end.png> <camera> <key> <seconds> [x,z,reach]

Prints where the walk started and ended, and saves a picture of the end. Give
the object's x,z as well, to prove the walk reached it. Fails if nothing moved,
or if it ended more than reach (1 m if left out) from the object.

${SETUP}

Example:
  node scene.mjs walk look.json end.png 0,1.5,2,0,0 w 3 0.4,-1.2`,
  async run(setup, out, camera, key, seconds, target) {
    if (!(+seconds > 0)) throw Error("Not a number of seconds: " + seconds);
    const start = numbers(camera, 5),
      goal = target && numbers(target, 2),
      view = await scene(setup),
      place = async () => {
        const at = await view.page.run("where()");
        return { at, text: at.map((v) => v.toFixed(2)).join(", ") };
      };
    await view.page.run(`look(${start})`);
    await pause(300);
    const from = await place();
    await view.page.hold(key, +seconds);
    await pause(200);
    const to = await place();
    await view.page.shoot(out);
    const moved = Math.hypot(to.at[0] - from.at[0], to.at[2] - from.at[2]);
    console.log(`From ${from.text} to ${to.text}, ${moved.toFixed(2)} m`);
    if (moved < 0.05) {
      console.error("It did not move. The start may be blocked");
      process.exitCode = 1;
    }
    if (goal) {
      const [x, z, reach = 1] = goal,
        left = Math.hypot(to.at[0] - x, to.at[2] - z);
      console.log(`Ended ${left.toFixed(2)} m from the object`);
      if (left > reach) {
        console.error("It never reached the object, so this proves nothing");
        process.exitCode = 1;
      }
    }
    await finish(view);
  },
};
export const wait = {
  about: "Open a page and wait for a long job, such as a light bake",
  takes: [2, 3],
  help: `scene wait - open a page and wait for a long job, such as a light bake

Usage: node scene.mjs wait <url> <expression> [minutes]

Opens the page, then waits until the JavaScript expression is true. Fails after
10 minutes unless you give another limit, or if the page reports an error. Start
the project's own server first.

Example:
  node scene.mjs wait http://127.0.0.1:8000 "window.done === true" 20`,
  async run(url, expression, minutes = 10) {
    if (!(+minutes > 0)) throw Error("Not a number of minutes: " + minutes);
    const page = await open(url);
    await page.until(expression, minutes * 60);
    console.log("Finished");
    await finish({ page, close: page.close });
  },
};
