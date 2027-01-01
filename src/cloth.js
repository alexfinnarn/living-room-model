import { BufferAttribute, BufferGeometry, Vector3 } from "three/webgpu";
// Settled shapes of the clothes, saved by npm run drape. Each garment is a set
// of grids of points. Stored as 16-bit words:
//   grid count
//   columns, rows and whether the columns wrap around, for each grid
//   x, y and z of every point in tenths of a millimetre
const unit = 1e4;
export function packCloth(parts, points) {
  const words = [parts.length];
  for (const { cols, rows, closed } of parts) words.push(cols, rows, +closed);
  for (const { first, cols, rows } of parts)
    for (let i = first * 3; i < (first + cols * rows) * 3; i++)
      words.push(Math.round(points[i] * unit));
  return new Uint8Array(Int16Array.from(words).buffer);
}
// Build one mesh from a saved garment. Relief gives the height of the surface
// in metres at (part, u, v). Every part takes an equal column of the texture.
// The pattern holds the same points laid out flat, so that the bake can give each
// panel one piece of the light map instead of cutting it at every fold.
export function cloth(bytes, relief) {
  const words = new Int16Array(bytes.slice().buffer),
    parts = words[0],
    position = [],
    normal = [],
    uv = [],
    index = [],
    pattern = [];
  let at = 1 + parts * 3;
  for (let part = 0; part < parts; part++) {
    const [cols, rows, closed] = words.subarray(1 + part * 3, 4 + part * 3),
      wide = closed ? cols : cols - 1,
      points = Array.from({ length: cols * rows }, (_, i) =>
        new Vector3().fromArray(words, at + i * 3).divideScalar(unit),
      ),
      point = (i, j) => points[j * cols + (i % cols)];
    at += cols * rows * 3;
    const normals = () => {
      const out = points.map(() => new Vector3()),
        a = new Vector3(),
        b = new Vector3();
      for (let j = 0; j < rows - 1; j++)
        for (let i = 0; i < wide; i++) {
          a.subVectors(point(i + 1, j + 1), point(i, j));
          b.subVectors(point(i, j + 1), point(i + 1, j));
          a.cross(b);
          for (const [u, v] of [
            [i, j],
            [i + 1, j],
            [i, j + 1],
            [i + 1, j + 1],
          ])
            out[v * cols + (u % cols)].add(a);
        }
      return out.map((v) => v.normalize());
    };
    if (relief)
      normals().forEach((v, i) =>
        points[i].addScaledVector(
          v,
          relief(part, (i % cols) / wide, Math.floor(i / cols) / (rows - 1)),
        ),
      );
    const facing = normals(),
      first = position.length / 3;
    let along = 0;
    for (let j = 0; j < rows; j++) {
      let width = 0;
      for (let i = 0; i < wide; i++)
        width += point(i, j).distanceTo(point(i + 1, j));
      for (let i = 0; i < cols && j; i++)
        along += point(i, j).distanceTo(point(i, j - 1)) / cols;
      for (let i = 0; i <= wide; i++) {
        pattern.push(part * 3 + width * (i / wide - 0.5), along, 0);
        position.push(...point(i, j));
        normal.push(...facing[j * cols + (i % cols)]);
        uv.push((part + 0.01 + (0.98 * i) / wide) / parts, j / (rows - 1));
        if (i === wide || j === rows - 1) continue;
        const p = first + j * (wide + 1) + i,
          q = p + wide + 1;
        index.push(p, p + 1, q + 1, p, q + 1, q);
      }
    }
  }
  const shape = new BufferGeometry();
  for (const [name, list, size] of [
    ["position", position, 3],
    ["normal", normal, 3],
    ["uv", uv, 2],
  ])
    shape.setAttribute(name, new BufferAttribute(new Float32Array(list), size));
  shape.userData.flat = pattern;
  return shape.setIndex(index);
}
