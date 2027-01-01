import {
  sx,
  sz,
  tvWidth,
  tvHeight,
  ottoman,
  coffeeTable,
  mediaStand,
  scratchingPost,
} from "./dimensions.js";
// Bake ambient contact and penumbra masks once. Simplified SDF solids
// approximate the furniture; only the finished textures are drawn each frame.
// Each solid is [center x,y,z, half extents x,y,z] in plan coordinates.
const solids = [
  [2.243, 0.228, 1.268, 0.213, 0.132, 0.098],
  [-0.767, 0.209, 1.59, 0.079, 0.195, 0.079],
  [-1.958, 0.259, 0.036, 0.16, 0.257, 0.209],
  [0.68, 0.44, -1.68, 1.67, 0.44, 0.49],
  [2.04, 0.44, -0.4, 0.49, 0.44, 0.83],
  [-1.31, 0.37, -1.77, 0.29, 0.37, 0.29],
  [2.117, 0.37, 0.76, 0.29, 0.37, 0.29],
  [-1.925, 0.63, -1.97, 0.291, 0.63, 0.204],
  [-1.189, 0.415, -0.796, 0.254, 0.415, 0.212],
  [-2.27, 0.403, -0.53, 0.256, 0.067, 0.714],
  [-1.65, 0.253, -0.29, 0.102, 0.253, 0.223],
  [-2.1, 0.79, 0.4, 0.22, 0.71, 0.2],
  [
    -0.114,
    1.02,
    1.97,
    (tvWidth + 0.024) / (2 * sx),
    (tvHeight + 0.024) / 2,
    0.047,
  ],
  [-1.585, 0.835, 1.972, 0.585, 0.6, 0.228],
  [-2.047, 0.335, -1.416, 0.132 / sx, 0.24, 0.136 / sz],
];
for (const i of [-0.14, 1.2])
  for (const j of [0.132, 0.491])
    solids.push([-2.55 + j, 0.19, -i, 0.03, 0.19, 0.03]);
for (const { x, z, width, depth, height } of [ottoman, coffeeTable, mediaStand])
  solids.push([
    x,
    height / 2,
    z,
    width / (2 * sx),
    height / 2,
    depth / (2 * sz),
  ]);
{
  const { x, z, height, base, column } = scratchingPost;
  for (const [tall, w] of [
    [height, column],
    [0.016, base],
  ])
    solids.push([x, tall / 2, z, w / (2 * sx), tall / 2, w / (2 * sz)]);
}
export function distance(x, y, z) {
  let best = 10;
  for (let i = 0; i < solids.length; i++) {
    const a = solids[i],
      u = (Math.abs(x - a[0]) - a[3]) * sx,
      v = Math.abs(y - a[1]) - a[4],
      w = (Math.abs(z - a[2]) - a[5]) * sz;
    if (Math.max(u, v, w) > best) continue;
    const m = Math.max(0, u),
      n = Math.max(0, v),
      o = Math.max(0, w);
    best = Math.min(
      best,
      Math.sqrt(m * m + n * n + o * o) + Math.min(0, Math.max(u, v, w)),
    );
  }
  return best;
}
export function penumbra(x, y, z, main) {
  const dx = main.position.x - x,
    dy = main.position.y - y,
    dz = main.position.z - z;
  const len = Math.sqrt((dx * sx) ** 2 + dy * dy + (dz * sz) ** 2);
  let visibility = 1,
    s = 0.024;
  for (let i = 0; i < 18 && s < len; i++) {
    const t = s / len,
      h = distance(x + dx * t, y + dy * t, z + dz * t);
    if (h < 0.003) return 0;
    visibility = Math.min(visibility, (4 * h) / s);
    s += Math.max(0.014, h);
  }
  return 1 - visibility;
}
