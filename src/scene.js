// Assemble the living room Three.js scene from modular builders.
// Builder order matters: src/baked/layout.bin and src/baked/scene.json rely on
// a stable mesh traversal order, so keep the sequence below unchanged unless
// you re-bake the light.
import { sx, sz } from "./dimensions.js";
import { createSceneContext } from "./scene/context.js";
import { buildShell } from "./scene/shell.js";
import { buildSeating } from "./scene/seating.js";
import { buildEntry } from "./scene/entry.js";
import { buildCorners } from "./scene/corners.js";
import { buildMediaWall } from "./scene/media-wall.js";
import { buildFloorDetails } from "./scene/floor-details.js";

const ctx = createSceneContext();
const walls = buildShell(ctx);
buildSeating(ctx, walls);
buildEntry(ctx, walls);
buildCorners(ctx, walls);
buildMediaWall(ctx, walls);
buildFloorDetails(ctx, walls);

export const { scene, loading, bakeOnly, obstacles, glossy } = ctx;
scene.updateMatrixWorld(true);

// Every surface that receives baked light, in a stable order.
export const lit = [];
scene.traverse((o) => {
  if (o.isMesh && !o.material.isMeshBasicMaterial) lit.push(o);
});

// Starting points as [x, z, yaw, pitch] in plan coordinates.
export const views = [
  [-1.01, 1.13, -0.628, -0.244],
  [-1.075, 0.267, 0.505, -0.446],
  [1.1, 0.075, 2.55, -0.22],
  [0.05, 0.12, 0.337, -0.166],
  [0.64, 1.19, -1.68, -0.23],
];

// Whether a person fits at a point, with 128 mm of clearance around furniture.
export function free(a, c) {
  return (
    Math.abs(a) < 2.39 &&
    Math.abs(c) < 2.038 &&
    !obstacles.some(
      ([u, v, w, h]) =>
        Math.abs(a - u) < w + 0.128 / sx && Math.abs(c - v) < h + 0.128 / sz,
    )
  );
}
