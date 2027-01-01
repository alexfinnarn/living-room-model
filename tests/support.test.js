import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./scene.js";
import { scratchingPost, sx, sz } from "../src/dimensions.js";
const { scene, T, MeshBVH } = await load();
// Gaps up to 5 mm pass. They are too small to see and finer than the baked shadows.
const LIMIT = 0.005,
  LOW = 0.05;
const same = new T.Matrix4();
// Each drawn mesh in world space, measured in metres.
function solids() {
  scene.updateMatrixWorld(true);
  const out = [];
  scene.traverse((mesh) => {
    if (!mesh.isMesh || !mesh.visible) return;
    const shape = new T.BufferGeometry();
    shape.setAttribute(
      "position",
      mesh.geometry.getAttribute("position").clone(),
    );
    if (mesh.geometry.index) shape.setIndex(mesh.geometry.index.clone());
    shape.applyMatrix4(mesh.matrixWorld);
    shape.computeBoundingBox();
    shape.boundsTree = new MeshBVH(shape);
    out.push({
      shape,
      tree: shape.boundsTree,
      box: shape.boundingBox,
      reach: shape.boundingBox.clone().expandByScalar(LIMIT),
    });
  });
  return out;
}
function touching(a, b) {
  if (!a.reach.intersectsBox(b.box)) return false;
  if (a.box.containsBox(b.box) || b.box.containsBox(a.box)) return true;
  if (a.tree.intersectsGeometry(b.shape, same)) return true;
  // The search can overestimate from one side when triangles differ greatly in size.
  const gap = (p, q) => p.tree.closestPointToGeometry(q.shape, same).distance;
  return gap(a, b) <= LIMIT || gap(b, a) <= LIMIT;
}
const place = ({ box }) =>
  [box.min, box.max]
    .map((v) => v.toArray().map((n) => n.toFixed(3)))
    .join(" to ");
// Groups of touching meshes that are cut off from the room itself.
function floating(parts) {
  const root = parts.map((_, i) => i),
    find = (i) => (root[i] === i ? i : (root[i] = find(root[i])));
  parts.forEach((a, i) => {
    for (let j = 0; j < i; j++)
      if (find(i) !== find(j) && touching(a, parts[j])) root[find(i)] = find(j);
  });
  const groups = new Map();
  parts.forEach((part, i) => {
    const key = find(i);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(part);
  });
  return [...groups.values()]
    .sort((a, b) => b.length - a.length)
    .slice(1)
    .map((g) => `${g.length} meshes near ${place(g[0])}`);
}
// Meshes just above the floor that rest on nothing lower. Catches furniture that
// hovers while its side touches a wall or a neighbour.
function hovering(parts) {
  return parts
    .filter(({ box }) => box.min.y > LIMIT && box.min.y < LOW)
    .filter(
      (a) =>
        !parts.some((b) => b.box.min.y < a.box.min.y - 1e-4 && touching(a, b)),
    )
    .map(place);
}
test("nothing floats free of the room", () => {
  assert.deepEqual(floating(solids()), []);
});
test("nothing hovers just above the floor", () => {
  assert.deepEqual(hovering(solids()), []);
});
test("a lifted object is reported", () => {
  const box = (w, h, y) => {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, w));
    mesh.position.set(1.35, y, 0.95); // Bare floor by the side table.
    scene.add(mesh);
    return mesh;
  };
  const added = [box(0.1, 0.1, 0.05)];
  assert.deepEqual(floating(solids()), []);
  added[0].position.y = 0.06;
  assert.equal(floating(solids()).length, 1);
  assert.equal(hovering(solids()).length, 1);
  // Hanging it from the ceiling joins it to the room, but it still hovers.
  added.push(box(0.02, 2.6, 1.35));
  assert.deepEqual(floating(solids()), []);
  assert.equal(hovering(solids()).length, 1);
  scene.remove(...added);
});
test("the scratching post is square and stands clear of the cat", () => {
  const { x, z, height, base } = scratchingPost,
    near = solids().filter(
      ({ box }) =>
        Math.abs(box.min.x + box.max.x - 2 * x * sx) < 0.03 &&
        Math.abs(box.min.z + box.max.z - 2 * z * sz) < 0.03 &&
        box.max.x - box.min.x < 0.5,
    ),
    size = new T.Vector3(),
    whole = near.reduce((all, { box }) => all.union(box), new T.Box3());
  whole.getSize(size);
  assert.ok(Math.abs(size.x - base) < 1e-3 && Math.abs(size.z - base) < 1e-3);
  assert.ok(Math.abs(whole.min.y) < 1e-3);
  assert.ok(Math.abs(whole.max.y - height) < 2e-3);
  const fur = solids().filter(
    ({ box }) => box.min.x > 1.65 && box.min.z > 1 && box.max.z < 1.3,
  );
  assert.ok(fur.length > 4);
  for (const part of fur)
    for (const piece of near) assert.ok(!touching(part, piece), place(part));
});
