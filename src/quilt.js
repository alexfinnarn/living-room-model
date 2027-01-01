import { BufferGeometry, Float32BufferAttribute } from "three/webgpu";
// Steps around a rolled edge.
const turns = 6;
// Lines along one axis. They follow the fabric, so they run on around both edges.
function lines(half, r, step) {
  const flat = half - r,
    n = Math.ceil((2 * flat) / step),
    out = [];
  for (let i = turns; i > 0; i--) out.push(-flat - (i / turns) * Math.PI * r);
  for (let i = 0; i <= n; i++) out.push(-flat + (2 * flat * i) / n);
  for (let i = 1; i <= turns; i++) out.push(flat + (i / turns) * Math.PI * r);
  return out;
}
// One fold of cloth, w by d and t thick, with round edges and an open underside.
// base(x, z) is the height it rests on, puff(u, v) lifts the top and
// bend(x, z) returns the final [x, z] of a point in the straight rectangle.
// The picture covers the top and runs down the ends and the front by reach.
export function fold(w, d, t, { base, puff, bend, reach = [t, t] }) {
  const r = t / 2,
    flat = [w / 2 - r, d / 2 - r],
    xs = lines(w / 2, r, 0.0135),
    zs = lines(d / 2, r, 0.0135),
    position = [],
    uv = [],
    index = [];
  const clamp = (v, m) => Math.max(-m, Math.min(m, v)),
    across = (v, m, reach) => {
      const over = (Math.abs(v) - m) / (0.75 * Math.PI * r),
        far = Math.min(Math.abs(v), m) + reach * clamp(Math.max(0, over), 1);
      return 0.5 + (Math.sign(v) * far) / (2 * (m + reach));
    };
  for (const a of xs)
    for (const c of zs) {
      const x = clamp(a, flat[0]),
        z = clamp(c, flat[1]),
        turn = Math.max(Math.abs(a - x), Math.abs(c - z)) / r,
        out = (r * Math.sin(turn)) / (Math.hypot(a - x, c - z) || 1),
        top = (1 + Math.cos(turn)) / 2,
        u = across(a, flat[0], reach[0]),
        v = across(c, flat[1], reach[1]),
        [px, pz] = bend(x + (a - x) * out, z + (c - z) * out);
      position.push(px, base(px, pz) + top * (t + puff(u, v)), pz);
      uv.push(u, 1 - v);
    }
  const n = zs.length;
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < n - 1; j++) {
      const k = i * n + j;
      index.push(k, k + 1, k + n, k + n, k + 1, k + n + 1);
    }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(position, 3));
  shape.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  shape.setIndex(index);
  shape.computeVertexNormals();
  return shape;
}
// Padding between diagonal rows of stitches, from 0 on a stitch to 1 between
// them. The rows cross wherever a and c are both whole numbers.
export function padding(a, c) {
  const s = Math.abs(Math.sin(Math.PI * (a + c))),
    t = Math.abs(Math.sin(Math.PI * (a - c)));
  return Math.sqrt(s * t);
}
