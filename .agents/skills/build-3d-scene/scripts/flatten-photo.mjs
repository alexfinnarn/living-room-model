// Redraw a wall, floor or roof from a photo as if seen straight on, to scale.
// Run through scene.mjs, which has the input format.
import { axes, measure } from "./measure-photo.mjs";
import { redraw } from "./straighten-photo.mjs";

const sub = (a, b) => a.map((v, i) => v - b[i]),
  dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0),
  cross = (a, b) =>
    [0, 1, 2].map(
      (i) => a[(i + 1) % 3] * b[(i + 2) % 3] - a[(i + 2) % 3] * b[(i + 1) % 3],
    );
// Nine numbers that turn a place on the surface into a photo pixel. Places run
// from 0 to 1 across and down. The last row gives the distance ahead.
export function view(cam, { topLeft, topRight, bottomLeft }, image) {
  const [right, up, back] = axes(cam.slice(3, 6)),
    f = Math.exp(cam[6]),
    across = sub(topRight, topLeft),
    down = sub(bottomLeft, topLeft),
    start = sub(topLeft, cam.slice(0, 3)),
    size = [Math.hypot(...across), Math.hypot(...down)];
  if (
    Math.abs(dot(across, down)) > 0.01 * size[0] * size[1] ||
    !dot(size, size)
  )
    throw Error("The top and left edges must meet at a right angle");
  // Facing out of the surface, for a picture that is not mirrored.
  if (dot(start, cross(down, across)) >= 0)
    throw Error(
      "The camera is behind this surface, so the picture would be mirrored. Name the corners as seen from the camera",
    );
  const row = (pick) => [across, down, start].map(pick),
    ahead = row((v) => -dot(v, back)),
    x = row((v) => f * dot(v, right)),
    y = row((v) => -f * dot(v, up));
  return {
    size,
    matrix: [
      ...x.map((v, i) => v + (image.width / 2) * ahead[i]),
      ...y.map((v, i) => v + (image.height / 2) * ahead[i]),
      ...ahead,
    ],
  };
}
// Where lines go, and the world position or distance written beside each.
export function ruler({ topLeft, topRight, bottomLeft }, step) {
  const marks = (from, to) => {
    const along = sub(to, from),
      long = Math.hypot(...along),
      axis = along.findIndex((v) => Math.abs(v) > 0.9999 * long),
      [a, b] = axis < 0 ? [0, long] : [from[axis], to[axis]],
      out = [];
    for (
      let i = Math.ceil(Math.min(a, b) / step - 1e-6);
      i * step <= Math.max(a, b) + 1e-6;
      i++
    )
      out.push([(i * step - a) / (b - a), +(i * step).toFixed(3)]);
    return { name: axis < 0 ? "m" : "xyz"[axis], marks: out };
  };
  return { across: marks(topLeft, topRight), down: marks(topLeft, bottomLeft) };
}
async function flatten(input) {
  const { photo, flatten: surfaces, image } = input;
  if (!photo || !surfaces?.length)
    throw Error('Give a "photo" and at least one surface in "flatten"');
  const solved = measure({ ...input, measure: [], place: [] }),
    bad = solved.checks.filter((c) => c.bad).map((c) => c.name);
  if (bad.length)
    throw Error(
      `The camera is not right. Far from its known place: ${bad.join(", ")}`,
    );
  if (solved.rival)
    throw Error(
      "Two different cameras fit these points. Add a known point off the plane",
    );
  const made = [];
  for (const surface of surfaces) {
    const { scale = 100, grid, even, out } = surface,
      { size, matrix } = view(solved.cam, surface, image);
    made.push({
      ...{ out, size, scale },
      ...(await redraw({
        ...{ photo, out, size, matrix, even, from: image },
        width: Math.round(size[0] * scale),
        lines: grid && ruler(surface, grid),
      })),
    });
  }
  return { cam: solved.cam, error: solved.error, made };
}
function print({ error, made }) {
  console.log(`Camera fits the known points to ${error.toFixed(1)} px`);
  for (const { out, size, scale, width, height, outside, finest } of made) {
    console.log(
      `Saved ${out}, ${width} x ${height}, ${size.map((v) => v.toFixed(2)).join(" x ")} m at ${scale} pixels per metre`,
    );
    const [low, high] = finest.map(Math.round);
    console.log(
      `  The photo has ${low} to ${high} pixels per metre here` +
        (low < scale / 2 ? ", so the coarse end is blurred." : "."),
    );
    if (outside > 0.001)
      console.log(
        `  ${(100 * outside).toFixed(1)}% falls outside the photo and is black.`,
      );
  }
}
export const command = {
  about: "Redraw a wall from a photo straight on and to scale",
  takes: [1],
  input: true,
  run: flatten,
  print,
  help: `scene flatten - redraw a wall, floor or roof as if seen straight on

Usage: node scene.mjs flatten <input.json> [--json]

Use the same file as for scene measure, and add two things:
  {
    "image": {...}, "known": [...],     as for scene measure
    "photo": "corner.jpg",
    "flatten": [{
      "out": "side.png",
      "topLeft": [-6, 2.9, 1.2],        as seen from the camera
      "topRight": [6, 2.9, 1.2],
      "bottomLeft": [-6, 0, 1.2],
      "scale": 100,                     optional, pixels per metre
      "grid": 0.5,                      optional, lines this many metres apart
      "even": true                      optional, as in scene straighten
    }, ...]
  }

It finds the camera first and refuses if the known points or checks disagree.
With grid, read positions straight off the picture. Lines carry the world
position when an edge follows an axis, and otherwise the distance along it.
Leave grid out for a texture.

Only things on the surface land in the right place. Anything that stands out
from it, such as a door frame, shifts away from the camera and looks too large.
To find its true place, flatten photos from two sides, then move all three
corners out by the same amount until both pictures agree. That amount is how far
it stands out.

Example:
  node scene.mjs flatten corner.json`,
};
