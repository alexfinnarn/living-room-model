import { BufferAttribute, BufferGeometry } from "three/webgpu";
// Light map coordinates are computed once by the bake and stored, because the
// packing depends on rounding that can differ between browsers.
// Stored as 16-bit words, gzipped. Words of one kind sit together and hold the
// difference from the word before, which compresses about eight times smaller:
//   mesh count
//   original vertices, vertices and triangles for each mesh
//   original vertex for each vertex, then every u, then every v
//   three vertices for each triangle
const range = 65535;
const through = async (bytes, stream) =>
  new Uint8Array(
    await new Response(
      new Blob([bytes]).stream().pipeThrough(stream),
    ).arrayBuffer(),
  );
export function packLayout(meshes, originals, sources) {
  const kinds = [[meshes.length], [], [], [], []];
  meshes.forEach(({ geometry }, i) => {
    const uv = geometry.getAttribute("uv1"),
      index = geometry.index.array;
    kinds[0].push(originals[i], uv.count, index.length / 3);
    for (let v = 0; v < uv.count; v++) {
      kinds[1].push(sources[i][v]);
      kinds[2].push(Math.round(uv.getX(v) * range));
      kinds[3].push(Math.round(uv.getY(v) * range));
    }
    for (const v of index) kinds[4].push(v);
  });
  const words = kinds.flat();
  if (words.some((w) => w > range)) throw Error("A mesh is too large to pack");
  // Storing in 16 bits wraps negative differences. Reading wraps them back.
  const out = Uint16Array.from(words, (w, i) => w - (words[i - 1] ?? 0));
  return through(out, new CompressionStream("gzip"));
}
// Give each mesh its own geometry with light map coordinates. Returns false and
// changes nothing when the meshes are not the ones that were baked.
export async function applyLayout(meshes, bytes) {
  const raw = await through(bytes, new DecompressionStream("gzip")),
    words = new Uint16Array(raw.buffer);
  for (let i = 1; i < words.length; i++) words[i] += words[i - 1];
  if (words[0] !== meshes.length) return false;
  const sizes = meshes.map((_, i) => words.subarray(1 + i * 3, 4 + i * 3)),
    total = sizes.reduce((sum, [, count]) => sum + count, 0);
  if (
    meshes.some(
      ({ geometry }, i) =>
        geometry.getAttribute("position").count !== sizes[i][0],
    )
  )
    return false;
  let at = 1 + meshes.length * 3,
    corner = at + total * 3;
  meshes.forEach((mesh, i) => {
    const [, count, triangles] = sizes[i],
      next = new BufferGeometry(),
      uv1 = new Float32Array(count * 2);
    for (const name of ["position", "normal", "uv"]) {
      const { array, itemSize } = mesh.geometry.getAttribute(name),
        out = new Float32Array(count * itemSize);
      for (let v = 0; v < count; v++)
        for (let k = 0; k < itemSize; k++)
          out[v * itemSize + k] = array[words[at + v] * itemSize + k];
      next.setAttribute(name, new BufferAttribute(out, itemSize));
    }
    for (let v = 0; v < count; v++) {
      uv1[v * 2] = words[at + total + v] / range;
      uv1[v * 2 + 1] = words[at + total * 2 + v] / range;
    }
    next.setAttribute("uv1", new BufferAttribute(uv1, 2));
    next.setIndex(
      new BufferAttribute(words.slice(corner, (corner += triangles * 3)), 1),
    );
    at += count;
    mesh.geometry = next;
  });
  return true;
}
// Position, size and colour of every lit surface and light source. The test
// compares this with the copy saved by the bake to find stale lighting.
export function signature(scene) {
  const rows = [];
  scene.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.computeBoundingBox();
    const box = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
    rows.push([
      ...[...box.min, ...box.max].map((v) => +v.toFixed(4)),
      o.material.color.getHex(),
      o.material.userData.power ?? 0,
    ]);
  });
  return rows;
}
