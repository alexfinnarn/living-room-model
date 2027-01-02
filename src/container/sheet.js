import * as T from "three/webgpu";

// A folded sheet with holes in it. The profile is a list of [across, out] points
// and the sheet runs straight in the other direction, from `from` to `to`.
// Holes are {a: [min, max], b: [min, max]} with a across the folds.
// place(a, b, out) gives the position, and uv(a, b) the place in the picture.
// Without holes, `from` and `to` may depend on a, to follow a sloping edge. Use
// flip when place turns the sheet over.
export function sheet({ profile, from, to, holes = [], place, uv, flip }) {
  const end = (edge, a) => (typeof edge === "function" ? edge(a) : edge);
  const positions = [],
    uvs = [];
  const edges = holes.flatMap(({ a }) => a);
  for (let i = 1; i < profile.length; i++) {
    const [a0, o0] = profile[i - 1],
      [a1, o1] = profile[i];
    // Split this strip wherever a hole starts or ends.
    const cuts = [a0, ...edges.filter((e) => e > a0 && e < a1), a1].sort(
      (p, q) => p - q,
    );
    const out = (a) =>
      a1 === a0 ? o0 : o0 + ((o1 - o0) * (a - a0)) / (a1 - a0);
    for (let c = 1; c < cuts.length; c++) {
      const [p, q] = [cuts[c - 1], cuts[c]],
        middle = (p + q) / 2;
      let spans = holes.length ? [[from, to]] : [[null, null]];
      for (const { a, b } of holes)
        if (middle > a[0] && middle < a[1])
          spans = spans.flatMap(([s, e]) =>
            [
              [s, Math.min(e, b[0])],
              [Math.max(s, b[1]), e],
            ].filter(([s, e]) => e - s > 1e-6),
          );
      // A flat step in the profile has two ends at the same place.
      const [op, oq] = a0 === a1 ? [o0, o1] : [out(p), out(q)];
      for (const [s, e] of spans) {
        const corner = [
          [p, s ?? end(from, p), op],
          [q, s ?? end(from, q), oq],
          [q, e ?? end(to, q), oq],
          [p, e ?? end(to, p), op],
        ];
        for (const k of flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) {
          positions.push(...place(...corner[k]));
          uvs.push(...(uv ? uv(corner[k][0], corner[k][1]) : [0, 0]));
        }
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  return geometry;
}

// Ridges at a steady pitch, centred on 0. `out` is 0 on the outermost faces.
export function corrugated({ pitch, depth, flat, count }, half) {
  const slope = (pitch - 2 * flat) / 2,
    points = [[-half, -depth]];
  for (let i = 0; i < count; i++) {
    const c = (i - (count - 1) / 2) * pitch;
    points.push(
      [c - flat / 2 - slope, -depth],
      [c - flat / 2, 0],
      [c + flat / 2, 0],
      [c + flat / 2 + slope, -depth],
    );
  }
  points.push([half, -depth]);
  return points.filter(([a], i) => !i || a >= points[i - 1][0]);
}

// Overlapping boards. Each course leans out toward its lower edge.
export function lapped(from, to, course, depth) {
  const points = [];
  for (let y = from; y < to - 1e-6; y += course) {
    const top = Math.min(to, y + course);
    points.push([y, depth], [top, depth * (1 - (top - y) / course)]);
  }
  return points;
}

// Wide boards with a narrow batten over each joint.
export function battened(from, to, board, batten, depth) {
  const points = [[from, 0]];
  for (let a = from + board / 2; a < to - batten; a += board)
    points.push(
      [a - batten / 2, 0],
      [a - batten / 2, depth],
      [a + batten / 2, depth],
      [a + batten / 2, 0],
    );
  points.push([to, 0]);
  return points;
}
