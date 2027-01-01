import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./scene.js";
const { scene, fold, padding, T } = await load();
test("a fold rests on its base, reaches its thickness and has round edges", () => {
  const shape = fold(0.6, 0.4, 0.04, {
    base: () => 0.5,
    bend: (x, z) => [x, z],
    puff: () => 0,
  });
  shape.computeBoundingBox();
  const { min, max } = shape.boundingBox;
  for (const [a, b] of [
    [min.x, -0.3],
    [max.x, 0.3],
    [min.y, 0.5],
    [max.y, 0.54],
    [min.z, -0.2],
    [max.z, 0.2],
  ])
    assert.ok(Math.abs(a - b) < 1e-6, `${a} ${b}`);
  assert.ok(shape.getAttribute("uv").array.every((v) => v >= 0 && v <= 1));
});
test("padding sinks to nothing along the stitches", () => {
  for (const [a, c] of [
    [0, 0],
    [2, 1],
    [0.3, 0.7],
  ])
    assert.ok(padding(a, c) < 1e-6);
  assert.ok(Math.abs(padding(0.5, 0) - 1) < 1e-9);
});
test("the patchwork is thick and padded and lies on the seat", () => {
  const quilt = scene.getObjectByName("quilt");
  const box = new T.Box3().setFromObject(quilt);
  assert.ok(box.min.y > 0.45 && box.min.y < 0.55, String(box.min.y));
  assert.ok(box.max.y > 0.59 && box.max.y < 0.7, String(box.max.y));
  // Heights across the middle of the top vary by more than a centimetre.
  const { array } = quilt.geometry.getAttribute("position"),
    tops = [];
  for (let i = 0; i < array.length; i += 3)
    if (Math.abs(array[i]) < 0.2 && Math.abs(array[i + 2]) < 0.15)
      tops.push(array[i + 1]);
  assert.ok(Math.max(...tops) - Math.min(...tops) > 0.01);
});
