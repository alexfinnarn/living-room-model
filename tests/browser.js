// End-to-end headless Chrome test for the built offline bundle (dist/Living-Room.html).
// Verifies startup, baked lightmap attachment, zero console/runtime errors, zero
// external network requests, HUD toggle + modifier-key guard, all five views,
// keyboard walking + stop-on-release, and mobile touch controls.
//
// Usage:
//   npm run test:browser
//   npm run test:browser -- --out browser-captures
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes, createHash } from "node:crypto";
import { existsSync, rmSync } from "node:fs";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { connect as tcpConnect } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { mediaStand, sx, sz } from "../src/dimensions.js";

const VIEW_SLUGS = ["entry", "guitar", "tv", "low", "hall"];
const DESKTOP = {
  width: 1280,
  height: 800,
  deviceScaleFactor: 1,
  mobile: false,
};
const MOBILE = { width: 390, height: 844, deviceScaleFactor: 1, mobile: true };
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

function parseOutDir(argv) {
  const index = argv.indexOf("--out");
  if (index === -1) return null;
  const dir = argv[index + 1];
  if (!dir) throw Error("Expected a directory path after --out");
  return resolve(dir);
}

function findChrome() {
  return (
    process.env.CHROME ??
    [
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/usr/bin/google-chrome",
      "/usr/bin/google-chrome-stable",
      "/usr/bin/chromium",
      "/usr/bin/chromium-browser",
    ].find((path) => existsSync(path))
  );
}

// Pure-Node RFC 6455 client for loopback CDP on Node 18/20 (where globalThis.WebSocket
// may not exist). Uses native WebSocket on Node 22+ / GitHub CI.
function openSocket(wsUrl) {
  if (typeof globalThis.WebSocket === "function") {
    return new Promise((resolveSocket, rejectSocket) => {
      const ws = new globalThis.WebSocket(wsUrl);
      const handlers = { message: [], error: [] };
      ws.onopen = () =>
        resolveSocket({
          send: (text) => ws.send(text),
          onMessage: (fn) => handlers.message.push(fn),
          close: () => ws.close(),
        });
      ws.onerror = (err) => rejectSocket(err.error ?? Error("WebSocket error"));
      ws.onmessage = ({ data }) => {
        for (const fn of handlers.message) fn(String(data));
      };
    });
  }

  return new Promise((resolveSocket, rejectSocket) => {
    const url = new URL(wsUrl);
    const key = randomBytes(16).toString("base64");
    const expected = createHash("sha1")
      .update(key + "258EAFA5-E914-47DA-95CA-C5AB0DC5B11")
      .digest("base64");
    const socket = tcpConnect(
      { host: url.hostname, port: Number(url.port) },
      () => {
        socket.write(
          `GET ${url.pathname}${url.search} HTTP/1.1\r\n` +
            `Host: ${url.host}\r\n` +
            `Upgrade: websocket\r\n` +
            `Connection: Upgrade\r\n` +
            `Sec-WebSocket-Key: ${key}\r\n` +
            `Sec-WebSocket-Version: 13\r\n\r\n`,
        );
      },
    );

    const listeners = [];
    let upgraded = false;
    let buffer = Buffer.alloc(0);
    let fragOpcode = 0;
    let fragChunks = [];

    function writeFrame(opcode, payload = Buffer.alloc(0)) {
      const mask = randomBytes(4);
      let header;
      if (payload.length < 126) {
        header = Buffer.alloc(2);
        header[0] = 0x80 | opcode;
        header[1] = 0x80 | payload.length;
      } else if (payload.length < 65536) {
        header = Buffer.alloc(4);
        header[0] = 0x80 | opcode;
        header[1] = 0x80 | 126;
        header.writeUInt16BE(payload.length, 2);
      } else {
        header = Buffer.alloc(10);
        header[0] = 0x80 | opcode;
        header[1] = 0x80 | 127;
        header.writeBigUInt64BE(BigInt(payload.length), 2);
      }
      const masked = Buffer.alloc(payload.length);
      for (let i = 0; i < payload.length; i++)
        masked[i] = payload[i] ^ mask[i & 3];
      socket.write(Buffer.concat([header, mask, masked]));
    }

    function drainFrames() {
      while (buffer.length >= 2) {
        const b0 = buffer[0];
        const b1 = buffer[1];
        const fin = (b0 & 0x80) !== 0;
        const opcode = b0 & 0x0f;
        const masked = (b1 & 0x80) !== 0;
        let len = b1 & 0x7f;
        let offset = 2;
        if (len === 126) {
          if (buffer.length < 4) return;
          len = buffer.readUInt16BE(2);
          offset = 4;
        } else if (len === 127) {
          if (buffer.length < 10) return;
          const big = buffer.readBigUInt64BE(2);
          if (big > BigInt(Number.MAX_SAFE_INTEGER))
            throw Error("WebSocket frame exceeds safe integer length");
          len = Number(big);
          offset = 10;
        }
        const maskLen = masked ? 4 : 0;
        if (buffer.length < offset + maskLen + len) return;
        let payload = buffer.subarray(offset + maskLen, offset + maskLen + len);
        if (masked) {
          const mask = buffer.subarray(offset, offset + 4);
          const unmasked = Buffer.alloc(len);
          for (let i = 0; i < len; i++) unmasked[i] = payload[i] ^ mask[i & 3];
          payload = unmasked;
        }
        buffer = buffer.subarray(offset + maskLen + len);

        if (opcode === 0x9) {
          writeFrame(0xa, payload);
          continue;
        }
        if (opcode === 0x8) {
          socket.end();
          return;
        }
        if (opcode === 0xa) continue;

        if (opcode === 0x0) {
          fragChunks.push(Buffer.from(payload));
          if (fin) {
            const full = Buffer.concat(fragChunks);
            fragChunks = [];
            if (fragOpcode === 0x1) {
              const text = full.toString("utf8");
              for (const fn of listeners) fn(text);
            }
            fragOpcode = 0;
          }
        } else if (fin) {
          if (opcode === 0x1) {
            const text = payload.toString("utf8");
            for (const fn of listeners) fn(text);
          }
        } else {
          fragOpcode = opcode;
          fragChunks = [Buffer.from(payload)];
        }
      }
    }

    socket.on("error", (err) => {
      if (!upgraded) rejectSocket(err);
    });

    socket.on("data", (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      if (!upgraded) {
        const end = buffer.indexOf("\r\n\r\n");
        if (end === -1) return;
        const header = buffer.subarray(0, end).toString("latin1");
        if (!/^HTTP\/1\.1 101 /i.test(header)) {
          rejectSocket(
            Error("CDP WebSocket upgrade failed: " + header.split("\r\n")[0]),
          );
          socket.destroy();
          return;
        }
        const acceptMatch = /^sec-websocket-accept:\s*(.+)$/im.exec(header);
        if (!acceptMatch || acceptMatch[1].trim() !== expected) {
          rejectSocket(Error("Invalid Sec-WebSocket-Accept from CDP"));
          socket.destroy();
          return;
        }
        upgraded = true;
        buffer = buffer.subarray(end + 4);
        resolveSocket({
          send: (text) => writeFrame(0x1, Buffer.from(text, "utf8")),
          onMessage: (fn) => listeners.push(fn),
          close: () => {
            try {
              writeFrame(0x8);
            } catch {}
            socket.destroy();
          },
        });
      }
      drainFrames();
    });
  });
}

async function launchChrome() {
  const chrome = findChrome();
  if (!chrome || !existsSync(chrome)) {
    throw Error(
      "Chrome not found. Install Chrome/Chromium or set CHROME to its path.",
    );
  }
  const profile = await mkdtemp(join(tmpdir(), "living-room-test-"));
  const args = [
    "--headless=new",
    "--remote-debugging-port=0",
    "--no-first-run",
    "--no-default-browser-check",
    "--user-data-dir=" + profile,
    "--hide-scrollbars",
    "--mute-audio",
  ];
  if (process.platform === "linux") {
    args.push(
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    );
  } else if (process.platform === "darwin") {
    args.push("--enable-unsafe-webgpu");
  }
  args.push("about:blank");

  const child = spawn(chrome, args, { stdio: ["ignore", "ignore", "pipe"] });
  const cleanup = () => {
    try {
      child.kill("SIGKILL");
    } catch {}
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  };
  process.once("exit", cleanup);

  const port = await new Promise((done, fail) => {
    let stderr = "";
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
      const match = /ws:\/\/[^:]+:(\d+)/.exec(stderr);
      if (match) done(match[1]);
    });
    child.once("error", fail);
    child.once("exit", (code) =>
      fail(Error(`Chrome exited early (${code}): ${stderr}`)),
    );
  });

  const tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const pageTab = tabs.find((t) => t.type === "page");
  if (!pageTab) throw Error("No page target found in headless Chrome");
  const ws = await openSocket(pageTab.webSocketDebuggerUrl);

  let nextId = 0;
  const pending = new Map();
  const errors = [];
  const externalRequests = [];
  const staleWarnings = [];

  ws.onMessage((raw) => {
    const msg = JSON.parse(raw);
    if (msg.id) {
      const entry = pending.get(msg.id);
      if (!entry) return;
      pending.delete(msg.id);
      return msg.error
        ? entry.reject(Error(msg.error.message))
        : entry.resolve(msg.result);
    }
    if (msg.method === "Runtime.exceptionThrown") {
      const { exception, text } = msg.params.exceptionDetails;
      errors.push(exception?.description ?? text);
    } else if (msg.method === "Runtime.consoleAPICalled") {
      const text = msg.params.args
        .map((a) => a.value ?? a.description ?? "")
        .join(" ");
      if (msg.params.type === "error") errors.push(text);
      if (
        msg.params.type === "warning" &&
        text.includes("The baked light does not fit")
      ) {
        staleWarnings.push(text);
      }
    } else if (msg.method === "Network.requestWillBeSent") {
      const url = msg.params.request.url;
      if (
        !url.startsWith("http://127.0.0.1:") &&
        !url.startsWith("data:") &&
        !url.startsWith("blob:")
      ) {
        externalRequests.push(url);
      }
    }
  });

  const send = (method, params = {}) =>
    new Promise((resolveMsg, rejectMsg) => {
      const id = ++nextId;
      pending.set(id, { resolve: resolveMsg, reject: rejectMsg });
      ws.send(JSON.stringify({ id, method, params }));
    });

  const run = async (expression) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (exceptionDetails) {
      throw Error(
        exceptionDetails.exception?.description ?? exceptionDetails.text,
      );
    }
    return result.value;
  };

  async function waitFrames(count = 2, extraMs = 150) {
    const expr = `new Promise((r) => { let n = ${count}; const tick = () => (--n <= 0 ? r(true) : requestAnimationFrame(tick)); requestAnimationFrame(tick); })`;
    await run(expr);
    if (extraMs > 0) await pause(extraMs);
  }

  async function dispatchKey(key, type = "keyDown", modifiers = 0) {
    const code = /^[a-z]$/i.test(key)
      ? "Key" + key.toUpperCase()
      : /^[0-9]$/.test(key)
        ? "Digit" + key
        : key;
    const params = { type, key, code, modifiers };
    if (key.length === 1)
      params.windowsVirtualKeyCode = key.toUpperCase().charCodeAt(0);
    await send("Input.dispatchKeyEvent", params);
  }

  async function pressKey(key, modifiers = 0) {
    await dispatchKey(key, "keyDown", modifiers);
    await dispatchKey(key, "keyUp", modifiers);
  }

  async function capturePng() {
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    return data;
  }

  async function sampleThumbnail(base64Png) {
    return run(`(async () => {
      const img = new Image();
      img.src = "data:image/png;base64,${base64Png}";
      await img.decode();
      const w = 64, h = 40;
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const g = c.getContext("2d");
      g.drawImage(img, 0, 0, w, h);
      const data = g.getImageData(0, 0, w, h).data;
      const rgb = new Array(w * h * 3);
      let sum = 0, sumSq = 0;
      const pixels = w * h;
      for (let i = 0; i < pixels; i++) {
        const r = data[i * 4], gr = data[i * 4 + 1], b = data[i * 4 + 2];
        rgb[i * 3] = r; rgb[i * 3 + 1] = gr; rgb[i * 3 + 2] = b;
        const lum = 0.2126 * r + 0.7152 * gr + 0.0722 * b;
        sum += lum;
        sumSq += lum * lum;
      }
      const mean = sum / pixels;
      const stdDev = Math.sqrt(Math.max(0, sumSq / pixels - mean * mean));
      return { mean, stdDev, rgb };
    })()`);
  }

  const close = async () => {
    try {
      ws.close();
    } catch {}
    const gone = new Promise((done) => child.once("exit", done));
    if (child.exitCode === null && !child.signalCode) {
      try {
        child.kill("SIGKILL");
      } catch {}
      await Promise.race([gone, pause(2000)]);
    }
    await pause(150);
    process.off("exit", cleanup);
    cleanup();
  };

  return {
    send,
    run,
    waitFrames,
    dispatchKey,
    pressKey,
    capturePng,
    sampleThumbnail,
    errors,
    externalRequests,
    staleWarnings,
    close,
  };
}

function meanAbsDiff(a, b) {
  let total = 0;
  for (let i = 0; i < a.length; i++) total += Math.abs(a[i] - b[i]);
  return total / a.length;
}

// Waits for something to become true. Software drawing, as on GitHub, is slow
// enough to run the page in slow motion, so a fixed wait would not do.
async function until(what, test, seconds = 30) {
  for (const end = Date.now() + seconds * 1000; ; await pause(100)) {
    const got = await test();
    if (got) return got;
    if (Date.now() > end) throw Error(`Waited ${seconds} s: ${what}`);
  }
}
// Two pictures in a row that match.
const atRest = (what, look) => {
  let last;
  return until(what, async () => {
    const next = await look(),
      same = last && meanAbsDiff(last.rgb, next.rgb) === 0;
    last = next;
    return same && next;
  });
};

async function main() {
  const started = Date.now();
  const outDir = parseOutDir(process.argv.slice(2));
  const distFile = resolve("dist/Living-Room.html");
  if (!existsSync(distFile)) {
    throw Error("Missing dist/Living-Room.html. Run npm run build first.");
  }
  const html = await readFile(distFile);
  if (outDir) await mkdir(outDir, { recursive: true });

  const server = createServer((req, res) => {
    const pathname = new URL(req.url, "http://127.0.0.1").pathname;
    if (pathname === "/" || pathname === "/Living-Room.html") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(html);
      return;
    }
    res.writeHead(404).end();
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const url = `http://127.0.0.1:${server.address().port}/`;

  const browser = await launchChrome();
  try {
    await browser.send("Runtime.enable");
    await browser.send("Page.enable");
    await browser.send("Network.enable");
    await browser.send("Emulation.setDeviceMetricsOverride", DESKTOP);

    const nav = await browser.send("Page.navigate", { url });
    if (nav.errorText)
      throw Error(`Failed to navigate to ${url}: ${nav.errorText}`);

    // Wait up to 60 s for startup to complete (<output> removed after first render).
    const deadline = Date.now() + 60_000;
    while (true) {
      if (browser.errors.length) {
        throw Error(
          "Page errors during startup:\n" + browser.errors.join("\n"),
        );
      }
      const status = await browser.run(
        `(() => { const o = document.querySelector("output"); return o ? o.textContent : null; })()`,
      );
      if (status === null) break;
      if (status && status !== "Building the room…") {
        throw Error("Room failed to initialize: " + status);
      }
      if (Date.now() > deadline) {
        throw Error("Timed out waiting for the room to finish rendering.");
      }
      await pause(200);
    }

    await browser.waitFrames(2, 150);
    const backend = await browser.run(
      `document.querySelector("canvas").dataset.backend`,
    );
    assert.match(backend, /^web(gpu|gl)$/);
    console.log(`PASS startup (1280x800, ${backend})`);

    // The hints fade by themselves, which would change pictures that should match.
    await browser.run(
      `document.head.insertAdjacentHTML("beforeend", "<style>#hud-hint { display: none }</style>")`,
    );

    // HUD toggle + modifier-key shortcut guard (Meta=4, Ctrl=2).
    await browser.pressKey("h");
    assert.equal(
      await browser.run(`document.body.classList.contains("hud-off")`),
      true,
      "Pressing h should hide controls",
    );
    await browser.pressKey("h", 4);
    assert.equal(
      await browser.run(`document.body.classList.contains("hud-off")`),
      true,
      "Meta+H must not toggle controls",
    );
    await browser.pressKey("h", 2);
    assert.equal(
      await browser.run(`document.body.classList.contains("hud-off")`),
      true,
      "Ctrl+H must not toggle controls",
    );
    console.log("PASS HUD toggle and modifier-key guard");

    // Clicking the menu backdrop closes the menu.
    await browser.pressKey("Escape");
    await pause(100);
    assert.equal(
      await browser.run(
        `document.querySelector("#menu").classList.contains("hidden")`,
      ),
      false,
      "Escape should open the menu",
    );
    await browser.run(`document.querySelector("#menu").click()`);
    await pause(100);
    assert.equal(
      await browser.run(
        `document.querySelector("#menu").classList.contains("hidden")`,
      ),
      true,
      "Clicking the menu backdrop should close the menu",
    );
    console.log("PASS menu backdrop dismiss");

    // Capture and verify all five preset views.
    const views = [];
    for (let i = 0; i < VIEW_SLUGS.length; i++) {
      await browser.pressKey(String(i + 1));
      const active = await browser.run(
        `[...document.querySelectorAll("[data-view]")].findIndex((b) => b.classList.contains("active"))`,
      );
      assert.equal(
        active,
        i,
        `Expected view ${i} active after pressing ${i + 1}`,
      );
      await browser.waitFrames(2, 150);
      const png = await browser.capturePng();
      if (outDir) {
        const file = join(outDir, `${i + 1}-${VIEW_SLUGS[i]}.png`);
        await writeFile(file, Buffer.from(png, "base64"));
      }
      const thumb = await browser.sampleThumbnail(png);
      assert.ok(
        thumb.mean > 10 && thumb.mean < 245 && thumb.stdDev > 8,
        `View ${i + 1} (${VIEW_SLUGS[i]}) looks blank/flat: mean=${thumb.mean.toFixed(1)} stdDev=${thumb.stdDev.toFixed(1)}`,
      );
      views.push(thumb);
      console.log(
        `PASS view ${i + 1} (${VIEW_SLUGS[i]}): mean=${thumb.mean.toFixed(1)}, stdDev=${thumb.stdDev.toFixed(1)}`,
      );
    }

    for (let i = 0; i < views.length; i++) {
      for (let j = i + 1; j < views.length; j++) {
        const diff = meanAbsDiff(views[i].rgb, views[j].rgb);
        assert.ok(
          diff > 8,
          `Views ${i + 1} (${VIEW_SLUGS[i]}) and ${j + 1} (${VIEW_SLUGS[j]}) look too similar (diff=${diff.toFixed(2)})`,
        );
      }
    }
    console.log("PASS all 5 views are distinct");

    // Keyboard walk forward and verify stopping when key is released.
    await browser.pressKey("1");
    await browser.waitFrames(2, 150);
    const beforeWalk = await browser.sampleThumbnail(
      await browser.capturePng(),
    );
    await browser.dispatchKey("w", "keyDown");
    await pause(550);
    await browser.dispatchKey("w", "keyUp");
    await browser.waitFrames(2, 150);
    const afterWalk = await browser.sampleThumbnail(await browser.capturePng());
    const walkDiff = meanAbsDiff(beforeWalk.rgb, afterWalk.rgb);
    assert.ok(
      walkDiff > 1.5,
      `Holding W should move the camera (diff=${walkDiff.toFixed(2)})`,
    );
    await pause(250);
    const settled = await browser.sampleThumbnail(await browser.capturePng());
    const drift = meanAbsDiff(afterWalk.rgb, settled.rgb);
    assert.equal(
      drift,
      0,
      `Camera should stop completely after releasing W (drift=${drift.toFixed(2)})`,
    );
    console.log(
      `PASS keyboard walk (diff=${walkDiff.toFixed(2)}, drift after release=${drift.toFixed(2)})`,
    );

    // Furniture stops the plain viewer, who goes by footprints and not by the
    // drawn shapes that stop a character. From the TV view, straight ahead leads
    // into the media stand.
    await browser.pressKey("3");
    await browser.waitFrames(2, 150);
    const viewerAt = async () =>
        (await browser.run(`document.querySelector("canvas").dataset.at`))
          .split(" ")
          .map(Number),
      setOff = await viewerAt(),
      // 128 mm is the clearance in src/scene.js.
      barrier = mediaStand.z * sz - mediaStand.depth / 2 - 0.128;
    let blocked, last;
    await browser.dispatchKey("w", "keyDown");
    try {
      blocked = await until("the viewer should be stopped", async () => {
        await browser.waitFrames(5, 100);
        const at = await viewerAt(),
          still = last && at.every((v, i) => v === last[i]);
        last = at;
        return still && Math.hypot(at[0] - setOff[0], at[2] - setOff[2]) > 0.25
          ? at
          : false;
      });
    } finally {
      await browser.dispatchKey("w", "keyUp");
    }
    const spare = barrier - blocked[2];
    // A slow frame moves the viewer up to 8 cm, and one that would not fit is
    // skipped.
    assert.ok(
      spare > -0.002 && spare < 0.08,
      `Stopped ${spare.toFixed(3)} m short of the media stand's limit`,
    );
    assert.ok(
      Math.abs(blocked[0] - mediaStand.x * sx) < mediaStand.width / 2 + 0.128,
      `Stopped beside the media stand, at ${blocked}`,
    );
    console.log(
      `PASS the media stand stops the viewer (${(spare * 100).toFixed(1)} cm spare)`,
    );

    // Mobile viewport and touch controls.
    await browser.send("Emulation.setDeviceMetricsOverride", MOBILE);
    await browser.send("Emulation.setTouchEmulationEnabled", { enabled: true });
    await browser.pressKey("h");
    await browser.waitFrames(2, 150);
    const sizes = await browser.run(
      `[...document.querySelectorAll("#touch-stick, .touch-action, #btn-menu, #quick button, #menu button")].filter((b) => b.getClientRects().length).map((b) => { const r = b.getBoundingClientRect(); return { name: b.ariaLabel || b.textContent, w: r.width, h: r.height, left: r.left, right: r.right }; })`,
    );
    assert.ok(sizes.length >= 12, `Only ${sizes.length} controls`);
    for (const { name, w, h, left, right } of sizes) {
      assert.ok(w >= 44 && h >= 44, `${name} is too small: ${w}x${h}`);
      assert.ok(
        left >= 0 && right <= MOBILE.width,
        `${name} is off the screen`,
      );
    }
    // Verify mobile HUD buttons are tall enough and carry visible labels.
    const hudCheck = await browser.run(`(() => {
      const btns = [...document.querySelectorAll("#btn-menu, #quick button")].filter(
        (b) => b.offsetParent || b.getClientRects().length,
      );
      return btns.map((b) => {
        const r = b.getBoundingClientRect();
        const label = b.querySelector(".hud-label");
        return {
          name: b.ariaLabel || b.textContent,
          h: r.height,
          text: label ? label.textContent.trim() : "",
          visible: label ? label.getBoundingClientRect().height > 0 : false,
        };
      });
    })()`);
    for (const { name, h, text, visible } of hudCheck) {
      assert.ok(h >= 52, `HUD button ${name} is too short on mobile: ${h}`);
      assert.ok(
        visible && text.length > 0,
        `HUD button ${name} lacks a visible label`,
      );
    }
    // Expanded quick groups all fit cleanly inside 390px on mobile.
    for (const [id, expected] of [
      ["#quick-as", 3],
      ["#quick-cat", 2],
    ]) {
      await browser.run(
        `document.querySelector("${id}").classList.add("open")`,
      );
      const groupSizes = await browser.run(
        `[...document.querySelectorAll("${id} button")].map((b) => {
          const r = b.getBoundingClientRect();
          return { name: b.ariaLabel || b.textContent, w: r.width, h: r.height, left: r.left, right: r.right };
        })`,
      );
      assert.equal(
        groupSizes.length,
        expected,
        `Expected ${expected} buttons in ${id}`,
      );
      for (const { name, w, h, left, right } of groupSizes) {
        assert.ok(
          w >= 44 && h >= 52,
          `Button ${name} in ${id} too small: ${w}x${h}`,
        );
        assert.ok(
          left >= 0 && right <= MOBILE.width,
          `Button ${name} in ${id} off screen: [${left}, ${right}]`,
        );
      }
      await browser.run(
        `document.querySelector("${id}").classList.remove("open")`,
      );
    }
    console.log(`PASS ${sizes.length} controls fit a phone`);

    // The thumbstick moves the viewer, and then each character.
    const look = async (name) => {
        await browser.waitFrames(2, 150);
        const png = await browser.capturePng();
        if (outDir)
          await writeFile(
            join(outDir, `${name}.png`),
            Buffer.from(png, "base64"),
          );
        return browser.sampleThumbnail(png);
      },
      stick = (type, y) =>
        browser.run(`(() => {
          const pad = document.querySelector("#touch-stick"), r = pad.getBoundingClientRect();
          pad.setPointerCapture = () => {};
          pad.dispatchEvent(new PointerEvent("${type}", { pointerId: 9, pointerType: "touch", button: 0, bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 + ${y} }));
        })()`);
    await browser.pressKey("1");
    await browser.pressKey("p");
    await browser.run(
      `document.querySelector('#quick-cat [data-value="behind"]').click()`,
    );
    for (const who of ["", "human", "cat"]) {
      const name = who || "viewer";
      await browser.run(
        `document.querySelector('#quick-as [data-value="${who}"]').click()`,
      );
      await pause(500);
      assert.equal(
        await browser.run("location.hash"),
        "#cat=behind" + (who && "&as=" + who),
      );
      const from = await look(`as-${name}`),
        where = async () =>
          (await browser.run(`document.querySelector("canvas").dataset.at`))
            .split(" ")
            .map(Number),
        start = who && (await where());
      await stick("pointerdown", -40);
      await pause(700);
      // The camera alone also changes the picture, so go by the distance.
      if (who)
        await until(`${name} should walk 25 cm`, async () => {
          const at = await where();
          return Math.hypot(at[0] - start[0], at[2] - start[2]) > 0.25;
        });
      const rate = await browser.run(
        `document.querySelector("#hud-fps").textContent`,
      );
      await stick("pointerup", -40);
      const to = await atRest(`${name} should stop`, () =>
          look(`as-${name}-moved`),
        ),
        moved = meanAbsDiff(from.rgb, to.rgb);
      assert.ok(moved > 1, `${name} did not move (diff=${moved.toFixed(2)})`);
      console.log(
        `PASS ${name} moves with the thumbstick (diff=${moved.toFixed(2)}, ${rate}) and stops`,
      );
    }

    // In first-person view, D strafes sideways instead of turning in place.
    await browser.run(
      `document.querySelector('#quick-as [data-value="human"]').click()`,
    );
    await atRest("the person should stand still", () => look("pov-ready"));
    await browser.run(`document.querySelector('[data-camera="pov"]').click()`);
    await browser.waitFrames(2, 150);
    const where = async () =>
        (await browser.run(`document.querySelector("canvas").dataset.at`))
          .split(" ")
          .map(Number),
      povBefore = await where();
    let strafed = 0;
    await browser.dispatchKey("d", "keyDown");
    try {
      strafed = await until(
        "holding D in POV should strafe sideways",
        async () => {
          const at = await where(),
            d = Math.hypot(at[0] - povBefore[0], at[2] - povBefore[2]);
          return d > 0.25 ? d : false;
        },
      );
    } finally {
      await browser.dispatchKey("d", "keyUp");
    }
    console.log(`PASS POV strafe moves sideways (${strafed.toFixed(2)} m)`);
    await browser.run(
      `document.querySelector('[data-camera="chase"]').click()`,
    );

    // A person puts their feet up, and gets up again to walk.
    await browser.run(`location.hash = "#as=human"`);
    await atRest("the person should appear", () => look("standing"));
    await browser.pressKey("r");
    await atRest("the person should sit down", () => look("sitting"));
    const sitting = await browser.run(
      `document.querySelector("canvas").dataset.at`,
    );
    assert.match(
      await browser.run(`document.querySelector("#hud-hint").textContent`),
      /Feet up at (19|20) in, seat at 2\d in, leaning back/,
    );
    await browser.pressKey("r");
    await atRest("the person should get up", () => look("up-again"));
    assert.notEqual(
      await browser.run(`document.querySelector("canvas").dataset.at`),
      sitting,
    );
    console.log("PASS a person lounges on the couch and gets up");

    assert.deepEqual(
      browser.staleWarnings,
      [],
      "Baked lightmap did not fit the scene",
    );
    assert.deepEqual(
      browser.externalRequests,
      [],
      "Unexpected external network requests",
    );
    assert.deepEqual(browser.errors, [], "Browser reported runtime errors");

    const seconds = ((Date.now() - started) / 1000).toFixed(1);
    console.log(`All browser checks passed in ${seconds} s.`);
  } finally {
    await browser.close();
    await new Promise((done) => server.close(done));
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
