import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./scene.js";
import { distance } from "../src/lighting.js";
import { pegs } from "../src/coatstand.js";
const { scene, obstacles, sx, sz, T, MeshBVH } = await load();
scene.updateMatrixWorld(true);
const rack = scene.getObjectByName("coat stand"),
  same = new T.Matrix4();
// Triangles of a part in world space, which is in metres.
function shapes(part) {
  const out = [];
  part.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const shape = new T.BufferGeometry();
    shape.setAttribute(
      "position",
      mesh.geometry.getAttribute("position").clone(),
    );
    shape.setIndex(mesh.geometry.index.clone());
    shape.applyMatrix4(mesh.matrixWorld);
    shape.boundsTree = new MeshBVH(shape);
    out.push(shape);
  });
  return out;
}
const holds = (stand, item) =>
  stand.some((a) =>
    item.some(
      (b) =>
        a.boundsTree.intersectsGeometry(b, same) ||
        a.boundsTree.closestPointToGeometry(b, same).distance <= 0.005,
    ),
  );
const names = [
  "green cap",
  "grey cap",
  "white cap",
  "dark cap",
  "helmet",
  "sun hat",
  "alpine hat",
  "hoodie",
];
test("everything on the coat stand rests on the post or a peg", () => {
  const wooden = rack.children
    .filter((o) => o.isMesh && !names.includes(o.name))
    .flatMap(shapes);
  for (const name of names)
    assert.ok(holds(wooden, shapes(rack.getObjectByName(name))), name);
});
test("the hoodie hangs from its peg and clears the floor", () => {
  const { min, max } = new T.Box3().setFromObject(
    rack.getObjectByName("hoodie"),
  );
  assert.ok(Math.abs(max.y - pegs.hoodie.tip[1]) < 0.02, "Run npm run hoodie");
  assert.ok(min.y > 0.06 && min.y < 0.16, `Hem at ${min.y} m`);
});
test("the coat stand stays off the wall and inside its footprint", () => {
  const { min, max } = new T.Box3().setFromObject(rack),
    { x, z } = rack.getWorldPosition(new T.Vector3());
  assert.ok(min.x > -2.55 * sx + 0.03);
  const covered = obstacles.some(
    ([u, v, w, d]) =>
      Math.abs(u - x / sx) < 0.1 &&
      min.x / sx > u - w - 0.001 &&
      max.x / sx < u + w + 0.001 &&
      min.z / sz > v - d - 0.001 &&
      max.z / sz < v + d + 0.001,
  );
  assert.ok(covered, "Update the block() after the coat stand");
  // The simplified solid covers the hoodie and stops short of the hat.
  assert.ok(distance(x / sx, 0.8, z / sz) < 0);
  assert.ok(distance(x / sx, 1.7, z / sz) > 0.1);
});
test("the hoodie faces outward, so the bake lights its outside", () => {
  const { geometry } = rack.getObjectByName("hoodie"),
    { position } = geometry.attributes,
    { array } = geometry.index,
    [a, b, c] = [0, 1, 2].map(() => new T.Vector3());
  // Panels that face away from each other enclose a positive volume.
  let volume = 0;
  for (let t = 0; t < array.length; t += 3) {
    [a, b, c].forEach((p, k) => p.fromBufferAttribute(position, array[t + k]));
    volume += a.dot(b.cross(c)) / 6;
  }
  assert.ok(volume > 0.001, `${volume} m³`);
});
