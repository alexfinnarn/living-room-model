// Turn a flat or gently curved pattern in a photo into a straight texture. Run
// through scene.mjs, which has the input format.
import { readFile, writeFile } from "node:fs/promises";
import { extname } from "node:path";
import { open } from "./look.mjs";

// These two also run inside the page, so they use nothing from this file.
export function solve(rows) {
  const a = rows.map((row) => [...row]),
    n = a.length;
  for (let i = 0; i < n; i++) {
    let best = i;
    for (let j = i; j < n; j++)
      if (Math.abs(a[j][i]) > Math.abs(a[best][i])) best = j;
    [a[i], a[best]] = [a[best], a[i]];
    if (Math.abs(a[i][i]) < 1e-12)
      throw Error("The points lie on one line or repeat");
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const f = a[j][i] / a[i][i];
      for (let k = i; k < a[j].length; k++) a[j][k] -= f * a[i][k];
    }
  }
  return a.map((row, i) => row.slice(n).map((v) => v / row[i]));
}
// Fit a flat plane seen in perspective, then bend it to pass through the points.
export function fit(points, size, solve) {
  const spots = points.map(([x, y, px, py]) => [
    x / size[0],
    y / size[1],
    px,
    py,
  ]);
  const scale = Math.max(...points.flatMap((p) => [p[2], p[3]]).map(Math.abs));
  const rows = spots.flatMap(([u, v, px, py]) => {
    const a = px / scale,
      b = py / scale;
    return [
      [u, v, 1, 0, 0, 0, -u * a, -v * a, a],
      [0, 0, 0, u, v, 1, -u * b, -v * b, b],
    ];
  });
  const h = solve(
    Array.from({ length: 8 }, (_, i) =>
      Array.from({ length: 9 }, (_, j) =>
        rows.reduce((sum, row) => sum + row[i] * row[j], 0),
      ),
    ),
  ).flat();
  const flat = (u, v) => {
    const w = (h[6] * u + h[7] * v + 1) / scale;
    return [(h[0] * u + h[1] * v + h[2]) / w, (h[3] * u + h[4] * v + h[5]) / w];
  };
  const miss = spots.map(([u, v, px, py]) => {
    const [a, b] = flat(u, v);
    return [px - a, py - b];
  });
  const worst = Math.max(...miss.map(([a, b]) => Math.hypot(a, b)));
  if (spots.length < 6) return { place: flat, worst };
  const pull = (d) => (d ? d * d * Math.log(d) : 0);
  const near = (u, v) => [
    ...spots.map(([a, b]) => pull(Math.hypot(u - a, v - b))),
    ...[1, u, v],
  ];
  const bend = solve([
    ...spots.map(([u, v], i) => [...near(u, v), ...miss[i]]),
    ...[() => 1, (p) => p[0], (p) => p[1]].map((take) => [
      ...spots.map(take),
      ...[0, 0, 0, 0, 0],
    ]),
  ]);
  const place = (u, v) => {
    const at = flat(u, v);
    near(u, v).forEach((w, i) => {
      at[0] += w * bend[i][0];
      at[1] += w * bend[i][1];
    });
    return at;
  };
  return { place, worst };
}
async function draw({ data, points, size, width, even, type }) {
  const picture = await createImageBitmap(await (await fetch(data)).blob());
  const paper = (w, h) => new OffscreenCanvas(w, h).getContext("2d");
  const from = paper(picture.width, picture.height);
  from.drawImage(picture, 0, 0);
  const { width: W, height: H } = picture,
    photo = from.getImageData(0, 0, W, H).data,
    height = Math.round((width * size[1]) / size[0]),
    { place, worst } = fit(points, size, solve),
    out = new Float32Array(width * height * 3);
  const linear = Float32Array.from({ length: 256 }, (_, i) =>
    i <= 10 ? i / 3294.6 : ((i / 255 + 0.055) / 1.055) ** 2.4,
  );
  let outside = 0;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const [a, b] = place((x + 0.5) / width, (y + 0.5) / height),
        i = Math.floor(a - 0.5),
        j = Math.floor(b - 0.5);
      if (i < 0 || j < 0 || i > W - 2 || j > H - 2) {
        outside++;
        continue;
      }
      const s = a - 0.5 - i,
        t = b - 0.5 - j,
        k = 4 * (j * W + i);
      for (let c = 0; c < 3; c++)
        out[3 * (y * width + x) + c] =
          (linear[photo[k + c]] * (1 - s) + linear[photo[k + 4 + c]] * s) *
            (1 - t) +
          (linear[photo[k + 4 * W + c]] * (1 - s) +
            linear[photo[k + 4 * W + 4 + c]] * s) *
            t;
    }
  // Brightness as a slope across the picture, on a scale where light multiplies.
  let slope = [0, 0];
  if (even) {
    const sums = Array.from({ length: 3 }, () => [0, 0, 0, 0]);
    for (let y = 0; y < height; y += 3)
      for (let x = 0; x < width; x += 3) {
        const p = 3 * (y * width + x),
          light = 0.21 * out[p] + 0.72 * out[p + 1] + 0.07 * out[p + 2],
          row = [1, x / width - 0.5, y / height - 0.5, Math.log(light + 0.002)];
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 4; j++) sums[i][j] += row[i] * row[j];
      }
    slope = solve(sums).flat().slice(1);
  }
  const result = paper(width, height),
    image = result.createImageData(width, height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const p = y * width + x,
        gain = Math.exp(
          -slope[0] * (x / width - 0.5) - slope[1] * (y / height - 0.5),
        );
      for (let c = 0; c < 3; c++) {
        const v = Math.min(1, out[3 * p + c] * gain);
        image.data[4 * p + c] =
          255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
      }
      image.data[4 * p + 3] = 255;
    }
  result.putImageData(image, 0, 0);
  const blob = await result.canvas.convertToBlob({ type, quality: 0.88 });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let text = "";
  for (let i = 0; i < bytes.length; i += 8192)
    text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const [a, b] = [place(0, 0.5), place(1, 0.5)];
  return {
    data: btoa(text),
    ...{ worst, slope, width, height },
    outside: outside / (width * height),
    across: Math.hypot(a[0] - b[0], a[1] - b[1]),
  };
}
export async function straighten(input) {
  const { photo, points, size, width = 1024, even = false } = input;
  if (points.length < 4) throw Error("Give at least four points");
  const kinds = {
    ".jpg": "jpeg",
    ".jpeg": "jpeg",
    ".png": "png",
    ".webp": "webp",
  };
  const kind = (file) => {
    const found = kinds[extname(file).toLowerCase()];
    if (!found) throw Error("Use a JPEG, PNG or WebP file: " + file);
    return "image/" + found;
  };
  const data = `data:${kind(photo)};base64,${(await readFile(photo)).toString("base64")}`;
  const job = { data, points, size, width, even, type: kind(input.out) };
  const page = await open("about:blank");
  try {
    const made = await page.run(
      `${solve};${fit};(${draw})(${JSON.stringify(job)})`,
    );
    await writeFile(input.out, Buffer.from(made.data, "base64"));
    delete made.data;
    return made;
  } finally {
    await page.close();
  }
}
function print(made, input) {
  console.log(`Saved ${input.out}, ${made.width} x ${made.height}`);
  console.log(
    `The points sit up to ${made.worst.toFixed(1)} photo pixels off a flat plane.`,
    input.points.length < 6
      ? "With fewer than six points nothing corrects for that."
      : "The curve was corrected at the points and guessed between them.",
  );
  if (made.across < made.width * 0.8)
    console.log(
      `The photo has only about ${Math.round(made.across)} pixels across this area, so a wider result adds no detail.`,
    );
  if (made.outside > 0.001)
    console.log(
      `${(100 * made.outside).toFixed(1)}% of the result falls outside the photo and is black.`,
    );
}
export const command = {
  about: "Turn a pattern in a photo into a straight texture",
  takes: [1],
  input: true,
  run: straighten,
  print,
  help: `scene straighten - turn a flat or gently curved pattern into a texture

Usage: node scene.mjs straighten <input.json> [--json]

  {
    "photo": "photo.jpg",
    "out": "pattern.jpg",
    "size": [0.6, 0.4],       real width and height of the area to keep
    "width": 1024,            pixels across the result
    "points": [[x, y, px, py], ...],
    "even": true              optional, remove one-sided brightness from a lamp
  }

Each point ties a spot on the pattern, from its top left corner, to a pixel in
the upright photo. Four corners are enough for something flat. For cloth, add
points where the pattern repeats, such as block corners. They also correct for
the curve. Pick them from enlarged crops.

even also flattens a real difference between two sides of a pattern, so compare
the result with the photo. Glare, folds and small shadows stay in.

Example:
  node scene.mjs straighten quilt.json`,
};
