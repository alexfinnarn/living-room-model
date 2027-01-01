// How much of each view does an object fill, and how fine a detail can show?
// Run through scene.mjs, which has the input format.
const NEAR = 0.05;
function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    turn = (a, b, c) =>
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const half = (list) => {
    const out = [];
    for (const q of list) {
      while (out.length > 1 && turn(out.at(-2), out.at(-1), q) <= 0) out.pop();
      out.push(q);
    }
    return out.slice(0, -1);
  };
  return [...half(p), ...half(p.reverse())];
}
// Keep the part of a polygon where axis i is above or below a limit.
function trim(shape, i, limit, sign) {
  const inside = (p) => sign * (p[i] - limit) >= 0;
  return shape.flatMap((a, k) => {
    const b = shape[(k + 1) % shape.length],
      out = inside(a) ? [a] : [];
    if (inside(a) !== inside(b)) {
      const t = (limit - a[i]) / (b[i] - a[i]);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    }
    return out;
  });
}
const area = (s) =>
  Math.abs(
    s.reduce((sum, a, i) => {
      const b = s[(i + 1) % s.length];
      return sum + a[0] * b[1] - b[0] * a[1];
    }, 0) / 2,
  );
export function share({ position, yaw, pitch, fov }, { min, max }, [w, h]) {
  const f = h / 2 / Math.tan((fov * Math.PI) / 360),
    [cy, sy, cp, sp] = [
      Math.cos(yaw),
      Math.sin(yaw),
      Math.cos(pitch),
      Math.sin(pitch),
    ];
  // Corners in camera space, with depth counted forward.
  const corners = Array.from({ length: 8 }, (_, k) => {
    const [x, y, z] = [0, 1, 2].map(
        (i) => (k & (1 << i) ? max : min)[i] - position[i],
      ),
      side = cy * x - sy * z,
      back = sy * x + cy * z;
    return [side, cp * y + sp * back, sp * y - cp * back];
  });
  const front = corners.filter((c) => c[2] >= NEAR);
  for (let a = 0; a < 8; a++)
    for (let i = 0; i < 3; i++) {
      const b = a | (1 << i);
      if (a === b || corners[a][2] >= NEAR === corners[b][2] >= NEAR) continue;
      const t = (NEAR - corners[a][2]) / (corners[b][2] - corners[a][2]);
      front.push(corners[a].map((v, j) => v + t * (corners[b][j] - v)));
    }
  const near = position.map((p, i) => Math.min(max[i], Math.max(min[i], p))),
    distance = Math.hypot(...near.map((v, i) => v - position[i]));
  const none = { share: 0, distance, pixel: distance / f };
  if (front.length < 3) return none;
  let shape = hull(
    front.map(([x, y, d]) => [w / 2 + (f * x) / d, h / 2 - (f * y) / d]),
  );
  for (const [i, limit, sign] of [
    [0, 0, 1],
    [0, w, -1],
    [1, 0, 1],
    [1, h, -1],
  ])
    shape = trim(shape, i, limit, sign);
  if (shape.length < 3) return none;
  const range = (i) =>
    [Math.min, Math.max].map((m) => Math.round(m(...shape.map((p) => p[i]))));
  return { ...none, share: area(shape) / (w * h), x: range(0), y: range(1) };
}
function run({ viewport, texel = 0, cameras, objects }) {
  return cameras.flatMap((camera) =>
    objects.map((object) => {
      const s = share(camera, object, viewport);
      // A bump needs about three samples across it to read as a shape.
      const detail = s.x && 3 * Math.max(texel, s.pixel);
      return { view: camera.name, object: object.name, ...s, detail };
    }),
  );
}
function print(rows) {
  console.log("view | object | share of view | pixels x, y | smallest detail");
  for (const s of rows)
    console.log(
      [
        s.view,
        s.object,
        s.share ? (100 * s.share).toFixed(1) + "%" : "not in view",
        s.x ? `${s.x.join("-")}, ${s.y.join("-")}` : "-",
        s.x ? Math.round(1000 * s.detail) + " mm" : "-",
      ].join(" | "),
    );
}
export const command = {
  about: "How much of each view an object fills, and the finest useful detail",
  takes: [1],
  input: true,
  run,
  print,
  help: `scene share - how much of each view an object fills

Usage: node scene.mjs share <input.json> [--json]

  {
    "viewport": [1280, 800],
    "texel": 0.013,           optional, metres of surface per light map pixel
    "cameras": [{ "name": "entry", "position": [x, y, z],
                  "yaw": 0, "pitch": 0, "fov": 71 }],
    "objects": [{ "name": "chair", "min": [x, y, z], "max": [x, y, z] }]
  }

Also prints the smallest detail that can read as a shape. Each object is treated
as a full box with nothing in front of it, so shares are upper limits. Take
pictures to see what is hidden.

Example:
  node scene.mjs share views.json`,
};
