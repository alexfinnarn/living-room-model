// Save sharp stills from a video. Run through scene.mjs. It plays the video in
// Chrome, so nothing else needs installing.
import { createReadStream } from "node:fs";
import { mkdir, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";
import { open } from "./look.mjs";

// Seeking needs a server that can send part of a file.
export function serve(file, length) {
  return createServer((ask, answer) => {
    if (ask.url !== "/video")
      return answer.writeHead(200, { "content-type": "text/html" }).end();
    const [, from, to] = /bytes=(\d+)-(\d*)/.exec(ask.headers.range) ?? [],
      start = +(from ?? 0),
      end = Math.min(to ? +to : length - 1, length - 1);
    if (start > end)
      return answer
        .writeHead(416, { "content-range": `bytes */${length}` })
        .end();
    answer.writeHead(from ? 206 : 200, {
      ...{ "accept-ranges": "bytes", "content-length": end - start + 1 },
      ...(from && { "content-range": `bytes ${start}-${end}/${length}` }),
    });
    const part = createReadStream(file, { start, end });
    answer.on("close", () => part.destroy());
    part.on("error", () => answer.destroy()).pipe(answer);
  });
}
// How much neighbouring pixels differ. Blur lowers it.
export function sharpness(pixels, width, height) {
  let sum = 0;
  const at = (x, y) => pixels[4 * (y * width + x) + 1];
  for (let y = 1; y < height - 1; y++)
    for (let x = 1; x < width - 1; x++)
      sum += Math.abs(
        4 * at(x, y) -
          at(x - 1, y) -
          at(x + 1, y) -
          at(x, y - 1) -
          at(x, y + 1),
      );
  return sum / ((width - 2) * (height - 2));
}
// These two run inside the page.
async function load() {
  const video = document.createElement("video");
  Object.assign(video, { muted: true, preload: "auto", src: "/video" });
  await new Promise((done, fail) => {
    video.onloadeddata = done;
    video.onerror = () => fail(Error("Chrome cannot play this video"));
  });
  window.video = video;
  return {
    ...{ seconds: video.duration, width: video.videoWidth },
    height: video.videoHeight,
  };
}
async function pick(times) {
  const { video } = window,
    paper = (w, h) =>
      new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true }),
    go = (t) =>
      new Promise((done) => {
        video.onseeked = done;
        video.currentTime = t;
      }),
    w = Math.min(960, video.videoWidth),
    h = Math.round((w * video.videoHeight) / video.videoWidth),
    small = paper(w, h);
  let best = { sharp: -1 };
  for (const time of times) {
    await go(time);
    small.drawImage(video, 0, 0, w, h);
    const sharp = sharpness(small.getImageData(0, 0, w, h).data, w, h);
    if (sharp > best.sharp) best = { time, sharp };
  }
  await go(best.time);
  const full = paper(video.videoWidth, video.videoHeight);
  full.drawImage(video, 0, 0);
  const blob = await full.canvas.convertToBlob({
      ...{ type: "image/jpeg", quality: 0.92 },
    }),
    bytes = new Uint8Array(await blob.arrayBuffer());
  let text = "";
  for (let i = 0; i < bytes.length; i += 8192)
    text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return { ...best, data: btoa(text) };
}
// Equal stretches of the video, with a few moments to try in each.
export const moments = (seconds, count, tries = 5) =>
  Array.from({ length: count }, (_, i) =>
    Array.from(
      { length: tries },
      (_, k) => ((i + (k + 0.5) / tries) * seconds) / count,
    ),
  );
async function frames(file, folder, amount = "24") {
  const count = Number(amount);
  if (!Number.isInteger(count) || count < 1)
    throw Error("The number of frames must be a whole number above 0");
  const { size } = await stat(file),
    server = serve(file, size);
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  let page;
  try {
    page = await open(`http://127.0.0.1:${server.address().port}/`);
    const about = await page.run(`(${load})()`);
    if (!Number.isFinite(about.seconds))
      throw Error("This video does not say how long it is");
    await mkdir(folder, { recursive: true });
    const saved = [];
    for (const times of moments(about.seconds, count)) {
      const { data, time, sharp } = await page.run(
          `${sharpness};(${pick})(${JSON.stringify(times)})`,
        ),
        number = String(saved.length + 1).padStart(3, "0"),
        out = join(folder, `frame-${number}-${time.toFixed(1)}s.jpg`);
      await writeFile(out, Buffer.from(data, "base64"));
      saved.push({ out, time, sharp });
    }
    return { ...about, saved };
  } finally {
    await page?.close();
    server.closeAllConnections();
    server.close();
  }
}
function print({ seconds, width, height, saved }) {
  console.log(
    `${seconds.toFixed(1)} s of video, ${width} x ${height}. Saved ${saved.length} frames`,
  );
  const middle = saved.map((f) => f.sharp).sort((a, b) => a - b)[
    Math.floor(saved.length / 2)
  ];
  for (const { out, sharp } of saved)
    console.log(out + (sharp < 0.6 * middle ? "  (blurred or plain)" : ""));
}
export const command = {
  about: "Save the sharpest stills from a video",
  takes: [2, 3],
  run: frames,
  print,
  help: `scene frames - save sharp stills from a video

Usage: node scene.mjs frames <video> <folder> [count] [--json]

Splits the video into count equal parts, 24 if left out, and saves the sharpest
of five moments from each. The time is in the file name. It uses Chrome, so
nothing else needs installing. A .mov from an iPhone works on a Mac. If Chrome
cannot play a video, export it again as H.264.

Frames marked as blurred or plain have little detail compared with the others.
Many cameras film with a narrower view than they use for photos, so solve the
lens of a frame on its own. Keep frames wherever the project allows private
pictures, and ask for fewer first, because each one costs time to look at.

Example:
  node scene.mjs frames walk-around.mp4 frames 30`,
};
