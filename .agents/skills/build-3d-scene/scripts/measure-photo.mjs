// Find where a photo was taken from, then measure other things in it. Run through
// scene.mjs, which has the input format. Assumes no lens distortion.
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => a.map((v, i) => v - b[i]);
// Columns are the camera's right, up and backward directions in the world.
export function axes([yaw, pitch, roll]) {
  const [a, b, c] = [yaw, pitch, roll].map(Math.cos),
    [d, e, f] = [yaw, pitch, roll].map(Math.sin);
  return [
    [a * c + d * e * f, b * f, a * e * f - d * c],
    [d * e * c - a * f, b * c, d * f + a * e * c],
    [d * b, -e, a * b],
  ];
}
// A camera is [x, y, z, yaw, pitch, roll, log of focal length].
export function project(cam, world, image) {
  const [right, up, back] = axes(cam.slice(3, 6)),
    p = sub(world, cam),
    depth = -dot(p, back),
    f = Math.exp(cam[6]);
  return [
    image.width / 2 + (f * dot(p, right)) / depth,
    image.height / 2 - (f * dot(p, up)) / depth,
    depth,
  ];
}
// How many pixels a straight edge passes from a pixel.
function beside(cam, [a, b], [u, v], image) {
  const [p, q] = [sub(a, cam), sub(b, cam)],
    across = [0, 1, 2].map(
      (i) => p[(i + 1) % 3] * q[(i + 2) % 3] - p[(i + 2) % 3] * q[(i + 1) % 3],
    ),
    [x, y, z] = axes(cam.slice(3, 6)).map((axis) => dot(across, axis)),
    f = Math.exp(cam[6]);
  return (
    (x * (u - image.width / 2) - y * (v - image.height / 2) - z * f) /
    (Math.hypot(x, y) || 1e-9)
  );
}
function errors(cam, points, image) {
  return points.flatMap(({ world, edge, pixel }) => {
    if (edge) return [beside(cam, edge, pixel, image)];
    const [u, v, depth] = project(cam, world, image);
    return depth > 0.01 ? [u - pixel[0], v - pixel[1]] : [1e4, 1e4];
  });
}
const sum = (r) => r.reduce((s, v) => s + v * v, 0);
export const rms = (cam, points, image) =>
  Math.sqrt(sum(errors(cam, points, image)) / points.length);
function solveLinear(A, b) {
  const n = b.length,
    M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let best = i;
    for (let j = i + 1; j < n; j++)
      if (Math.abs(M[j][i]) > Math.abs(M[best][i])) best = j;
    [M[i], M[best]] = [M[best], M[i]];
    if (Math.abs(M[i][i]) < 1e-14) return null;
    for (let j = i + 1; j < n; j++) {
      const k = M[j][i] / M[i][i];
      for (let c = i; c <= n; c++) M[j][c] -= k * M[i][c];
    }
  }
  const x = Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    x[i] = M[i][n];
    for (let c = i + 1; c < n; c++) x[i] -= M[i][c] * x[c];
    x[i] /= M[i][i];
  }
  return x;
}
// Levenberg-Marquardt with numeric derivatives.
function refine(start, points, image, free, rounds = 80) {
  let cam = [...start],
    r = errors(cam, points, image),
    cost = sum(r),
    damping = 1e-2;
  for (let k = 0; k < rounds; k++) {
    const J = Array.from({ length: free }, (_, i) => {
      const next = [...cam];
      next[i] += 1e-6;
      return errors(next, points, image).map((v, j) => (v - r[j]) / 1e-6);
    });
    const A = J.map((a, i) =>
      J.map(
        (b, j) =>
          a.reduce((s, v, n) => s + v * b[n], 0) * (i === j ? 1 + damping : 1),
      ),
    );
    const step = solveLinear(
      A,
      J.map((a) => -a.reduce((s, v, n) => s + v * r[n], 0)),
    );
    if (!step) break;
    const next = cam.map((v, i) => v + (step[i] ?? 0)),
      nextR = errors(next, points, image),
      nextCost = sum(nextR);
    if (nextCost < cost) {
      const done = cost - nextCost < 1e-12 * (1 + cost);
      [cam, r, cost] = [next, nextR, nextCost];
      damping = Math.max(1e-9, damping / 5);
      if (done) break;
    } else if ((damping *= 4) > 1e12) break;
  }
  return { cam, cost };
}
// Try many starting places, because a flat target can fit from two sides.
export function solve({ known, image, focal }) {
  const edges = known.filter((p) => p.edge).length,
    // An edge fixes a pixel in one direction, a point in two.
    n = known.length - edges / 2;
  // One more than the camera needs, so that a wrong point can show up.
  if (n < (focal ? 3.5 : 4))
    throw Error(
      "Give at least 4 known points, or 3 and an edge if focal is given. Two edges count as one point",
    );
  const spots = known.flatMap((p) => p.edge ?? [p.world]),
    middle = [0, 1, 2].map(
      (i) => spots.reduce((s, p) => s + p[i], 0) / spots.length,
    ),
    size = Math.max(...spots.map((p) => Math.hypot(...sub(p, middle)))),
    ahead = (cam, p) => project(cam, p, image)[2] > 0.01,
    long = Math.max(image.width, image.height),
    free = focal ? 6 : 7,
    found = [];
  for (const f of focal ? [focal] : [0.7 * long, 1.1 * long])
    for (const far of [3, 7])
      for (let a = 0; a < 8; a++)
        for (const lift of [-0.4, 0.4]) {
          const yaw = (a * Math.PI) / 4 + 0.2,
            d = far * size,
            start = [
              middle[0] + d * Math.sin(yaw) * Math.cos(lift),
              middle[1] + d * Math.sin(lift),
              middle[2] + d * Math.cos(yaw) * Math.cos(lift),
              yaw,
              -lift,
              0,
              Math.log(f),
            ];
          const fit = refine(start, known, image, free);
          if (
            known.every((p) =>
              (p.edge ?? [p.world]).some((q) => ahead(fit.cam, q)),
            )
          )
            found.push(fit);
        }
  if (!found.length) throw Error("No camera fits these points");
  found.sort((a, b) => a.cost - b.cost);
  const best = found[0],
    level = (c) => Math.sqrt(c / n);
  // A second, clearly different camera that fits nearly as well.
  const rival = found.find(
    (s) =>
      Math.hypot(...[0, 1, 2].map((i) => s.cam[i] - best.cam[i])) >
        0.1 * size && level(s.cost) < level(best.cost) + 1,
  );
  const turn = 2 * Math.PI;
  best.cam[3] -= turn * Math.round(best.cam[3] / turn);
  return {
    ...{ cam: best.cam, error: level(best.cost), free, rival: rival?.cam },
    few: n < 4,
  };
}
// Where the line of sight through a pixel meets a plane.
export function locate(cam, [u, v], { point, normal }, image) {
  const [right, up, back] = axes(cam.slice(3, 6)),
    f = Math.exp(cam[6]),
    ray = [0, 1, 2].map(
      (i) =>
        (right[i] * (u - image.width / 2)) / f -
        (up[i] * (v - image.height / 2)) / f -
        back[i],
    ),
    t = dot(sub(point, cam), normal) / dot(ray, normal);
  return t > 0 && Number.isFinite(t) ? ray.map((r, i) => cam[i] + t * r) : null;
}
function random(seed) {
  const next = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return () =>
    Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
}
// Say what is wrong when the known points cannot all be right.
function disagree({ known, image, focal }, error, noise) {
  const most = 3 * noise,
    names = known.map((p, i) => p.name ?? `number ${i + 1}`),
    better = known
      .map((_, i) => {
        const rest = known.filter((_, j) => j !== i),
          n = rest.length - rest.filter((p) => p.edge).length / 2;
        // Fewer than five always fit something, so they prove nothing.
        if (n < 5) return null;
        try {
          return {
            name: names[i],
            error: solve({ known: rest, image, focal }).error,
          };
        } catch {
          return null;
        }
      })
      .filter((p) => p && p.error < most)
      .sort((a, b) => a.error - b.error)[0];
  return Error(
    `The known points do not agree. They miss by ${error.toFixed(1)} px, and ${most.toFixed(1)} is the most to accept. No sizes given.\n` +
      (better
        ? `Without ${better.name} the rest miss by ${better.error.toFixed(1)} px, so check that one first.\n`
        : "Leaving out any single one does not help, so several may be wrong.\n") +
      "A known position must be measured on the real thing. If you read it from the model, the model may be wrong.",
  );
}
export function measure(input) {
  const { image, known, check = [], measure: wanted = [], place = [] } = input,
    noise = input.pixelError ?? 1.5,
    result = solve(input),
    { cam, free } = result;
  if (result.error > 3 * noise) throw disagree(input, result.error, noise);
  const length = (c, { plane, pixels, along }) => {
    const [a, b] = pixels.map((p) => locate(c, p, plane, image));
    if (!a || !b) return NaN;
    return along
      ? Math.abs(dot(sub(a, b), along)) / Math.hypot(...along)
      : Math.hypot(...sub(a, b));
  };
  // Repeat with every picked point nudged, to see how far the sizes move.
  const normal = random(1),
    nudge = ([u, v]) => [u + noise * normal(), v + noise * normal()],
    runs = wanted.map(() => []),
    spots = place.map(() => []);
  for (let k = 0; k < 200; k++) {
    const points = known.map((p) => ({ ...p, pixel: nudge(p.pixel) })),
      c = refine(cam, points, image, free, 25).cam;
    wanted.forEach((w, i) =>
      runs[i].push(length(c, { ...w, pixels: w.pixels.map(nudge) })),
    );
    place.forEach((p, i) => {
      const spot = locate(c, nudge(p.pixel), p.plane, image);
      if (spot) spots[i].push(spot);
    });
  }
  const at = (list, q) => list[Math.floor(q * (list.length - 1))];
  return {
    ...result,
    fov: (360 / Math.PI) * Math.atan(image.height / 2 / Math.exp(cam[6])),
    checks: check.map((c) => {
      const off = Math.hypot(...errors(cam, [c], image));
      return { name: c.name, off, bad: off > 5 * noise };
    }),
    sizes: wanted.map((w, i) => {
      const good = runs[i].filter(Number.isFinite).sort((a, b) => a - b);
      return {
        name: w.name,
        value: length(cam, w),
        low: at(good, 0.05),
        high: at(good, 0.95),
        rival: result.rival && length(result.rival, w),
      };
    }),
    places: place.map((p, i) => {
      const value = locate(cam, p.pixel, p.plane, image);
      if (!value) throw Error(p.name + " is not in line with its plane");
      const range = value.map((_, k) => {
        const list = spots[i].map((s) => s[k]).sort((a, b) => a - b);
        return [at(list, 0.05), at(list, 0.95)];
      });
      const rival =
        result.rival && locate(result.rival, p.pixel, p.plane, image);
      return { name: p.name, value, range, rival };
    }),
  };
}
function print(r) {
  const show = (list, d = 3) => list.map((v) => v.toFixed(d)).join(", ");
  console.log("Camera position (m):   " + show(r.cam.slice(0, 3)));
  console.log("Yaw, pitch, roll (rad): " + show(r.cam.slice(3, 6)));
  console.log("Vertical field of view: " + r.fov.toFixed(1) + " degrees");
  console.log(
    "Focal length:          " + Math.exp(r.cam[6]).toFixed(0) + " px",
  );
  console.log("Fit to known points:   " + r.error.toFixed(2) + " px");
  for (const c of r.checks)
    console.log(`Check, ${c.name}: ${c.off.toFixed(1)} px off`);
  for (const s of r.sizes)
    console.log(
      `${s.name}: ${s.value.toFixed(3)} m, likely ${s.low.toFixed(3)} to ${s.high.toFixed(3)}` +
        (s.rival ? `, or ${s.rival.toFixed(3)} from the other camera` : ""),
    );
  for (const p of r.places) {
    const axes = p.value.map((v, k) => {
      const [low, high] = p.range[k];
      const spread = high - low > 0.0005;
      return (
        "XYZ"[k] +
        ` ${v.toFixed(3)}` +
        (spread ? ` (${low.toFixed(3)} to ${high.toFixed(3)})` : "")
      );
    });
    console.log(
      `${p.name}: ${axes.join(", ")}` +
        (p.rival ? `, or ${show(p.rival)} from the other camera` : ""),
    );
  }
  const bad = r.checks.filter((c) => c.bad).map((c) => c.name);
  if (bad.length) {
    console.error(
      `Do not trust these sizes. Far from its known place: ${bad.join(", ")}`,
    );
    process.exitCode = 1;
  }
  if (!r.checks.length)
    console.log("No check points given. A good fit alone does not prove this.");
  if (r.few)
    console.log(
      "Only just enough points, so a small fit error proves little. Add a check.",
    );
  if (r.rival)
    console.log(
      "WARNING: a camera at " +
        show(r.rival.slice(0, 3)) +
        " fits almost as well. Add a known point off the plane.",
    );
}
export const command = {
  about: "Find a photo's camera, then sizes and positions in it",
  takes: [1],
  input: true,
  run: measure,
  print,
  help: `scene measure - find where a photo was taken from, then measure things in it

Usage: node scene.mjs measure <input.json> [--json]

Pixels are counted from the top left:
  {
    "image": { "width": 961, "height": 1280 },
    "focal": 1050,            optional, in pixels. Left out, it is solved too
    "pixelError": 1.5,        optional, how far off a picked point may be
    "known": [{ "name": "screen corner", "world": [0, 0, 0],
                "pixel": [120, 340] },
              { "name": "top edge", "edge": [[0, 0, 0], [1, 0, 0]],
                "pixel": [300, 352] }, ...],
    "check": [{ "name": "door top", "world": [...], "pixel": [...] }],
    "measure": [{ "name": "stand height",
                  "plane": { "point": [0, 0, 0.4], "normal": [0, 0, 1] },
                  "along": [0, 1, 0],   optional, count only this direction
                  "pixels": [[150, 700], [150, 880]] }],
    "place": [{ "name": "stand, front left foot",
                "plane": { "point": [0, 0, 0], "normal": [0, 1, 0] },
                "pixel": [140, 905] }]
  }
known    4 or more points that are not on one line, measured on the real thing
         and not read from the model. An edge is any straight line between two
         known places that passes through the pixel, for when a corner is hidden
         or blurred. Two edges count as one point. With focal, 3 points and
         an edge are enough
check    known points left out of the solve, so they show whether to trust it
measure  a size, given the plane that both pixels lie on, because one photo
         cannot give depth
place    a position, from a pixel where something touches a known plane

Prints the camera as Three.js uses it, with rotation order YXZ, and a likely
range for each size and position. Assumes an uncropped photo, so the lens points
at the centre, and no lens distortion.

Fails, and gives no sizes, if the known points miss by more than three times
pixelError. Raise pixelError for a large photo, where a careful pick is still a
few pixels off. Also fails if a check misses by more than five times.

Example:
  node scene.mjs measure tv-wall.json`,
};
