import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./scene.js";
import { distance } from "../src/lighting.js";
import { mediaStand } from "../src/dimensions.js";
const { scene, sx, sz, T, unwrapUVs, free } = await load();
const clothes = [];
scene.traverse((o) => {
  if (o.geometry?.userData.flat && o.parent.name === "clothes") clothes.push(o);
});
const corners = clothes.map((o) => new T.Box3().setFromObject(o, true));
// Hooks 1, 4 and 3 hold the hoodie, softshell and puffer.
const hooks = [0, 3, 2].map((i) => -(1.15 + i * 0.243) * sx);
test("each garment hangs from its own hook, clear of the floor and the wall", () => {
  assert.equal(clothes.length, 3);
  corners.forEach(({ min, max }, i) => {
    assert.ok(min.x < hooks[i] && max.x > hooks[i], `Hook of garment ${i}`);
    assert.ok(max.y > 1.4 && max.y < 1.45, `Top ${max.y}`);
    assert.ok(min.y > 0.2 && min.y < 0.6, `Bottom ${min.y}`);
    assert.ok(max.z < 2.2 * sz, `Wall ${max.z}`);
  });
});
test("clothes stay out of the carton and the console", () => {
  const p = new T.Vector3();
  for (const o of clothes) {
    const { position } = o.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld);
      const x = -p.x / sx,
        z = 2.2 - p.z / sz;
      const { width, depth, height } = mediaStand;
      const carton = x < 1.024 && z < 0.1745 && p.y > height,
        stand =
          x < width / (2 * sx) - mediaStand.x &&
          z < 2.2 - mediaStand.z + depth / (2 * sz) &&
          p.y < height;
      assert.ok(!carton && !stand, `${x}, ${p.y}, ${z}`);
    }
  }
});
test("footprint and lighting proxy cover the clothes", () => {
  for (const { min, max } of corners)
    for (const x of [min.x, max.x]) {
      assert.equal(free(x / sx, min.z / sz), false);
      assert.ok(distance(x / sx, 0.9, (min.z + max.z) / 2 / sz) < 0);
    }
});
test("cloth takes few pieces of the light map when laid out flat", () => {
  for (const { geometry } of clothes) {
    const flat = geometry.clone();
    flat.setAttribute(
      "position",
      new T.Float32BufferAttribute(geometry.userData.flat, 3),
    );
    const { charts } = unwrapUVs(new T.Mesh(flat), {
      resolution: 2048,
      texelsPerUnit: 75,
    });
    assert.ok(charts.length < 60, `${charts.length} pieces`);
  }
});
