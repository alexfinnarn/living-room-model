# Editing and verifying the scene

## Move the scratching post

Use this as an exercise in a working branch. The example leaves the checked-in scene unchanged.

1. Find `scratchingPost` in [dimensions.js](../src/dimensions.js). Its centre is at plan X = 1.85, Z = 1.6. Moving it 10 cm toward the room centre along X gives `1.85 - 0.10 / sx`, approximately 1.728. Keep Z unchanged.
2. The mesh, the `block()` footprint in [scene.js](../src/scene.js) and the distance field in [lighting.js](../src/lighting.js) all read that entry, so nothing else needs the new position. The footprint uses **full** width and depth. The helper halves them for collision checks. The camera adds another 0.128 m of clearance on each side.
3. For an object whose numbers are written in place, update the group, its `block()` call and its boxes in lighting.js together. Box sizes there are already **half** extents. For an object attached to a wall, rotate and translate its local centre into plan coordinates before updating its boxes.
4. The post test probes the centre, a point beside the column and a point on the base. It follows the same entry. For another object add probes like these, and test at column height, because a point on the old base can still be inside the moved base.
5. [Bake the light again](baking.md) with `npm run bake`. Until then the old shadow stays where it was and `npm test` reports that the scene changed after the bake.
6. Rebuild and inspect the Hall view. Walk toward the post, slide past its sides and check the gap between the base, register and side table. Look for an abandoned dark patch at the old position.

## Change the clothes on the hooks

The clothes are not built by hand. [drape.js](../drape.js) cuts each garment to size, drops it from its hook and saves the settled shape in src/cloth.

1. Change the garment's entry near the `top("shell", …)` calls. `length`, `sleeve`, `chest` and `hood` are in metres. `yaw` turns it on its hook, and a larger `bend` makes the cloth softer. Colours and stitching are in [scene.js](../src/scene.js) and need no new drape.
2. Run `npm run drape`. It takes about a minute, needs no browser and prints the space each garment takes up. The same settings give the same shape.
3. If that space changed, update the `block()` call and the box in [lighting.js](../src/lighting.js) for the hooks. [cloth.test.js](../tests/cloth.test.js) checks both.
4. Bake the light again.

If you move the hooks, cap, tall carton or console, change them at the top of drape.js too and run it again. It keeps its own copy of their positions.

## Set objects down

[support.test.js](../tests/support.test.js) measures the gaps between the drawn meshes. It fails in two cases and prints the position of each problem in metres.

- **Floating.** A mesh, or a group of touching meshes, is more than 5 mm from everything else. Pictures and hooks pass because they touch a wall.
- **Hovering.** A mesh starts between 5 mm and 5 cm above the floor and touches nothing lower. This catches furniture that is held up only by a neighbour or by something hanging above it.

`b()`, `cyl()` and `oval()` take the **centre** of a shape, so to rest one on a surface use the surface height plus half the shape's height. The check does not notice shapes that sink into each other, or a hovering object whose side touches something lower. Look for those from close to the floor by holding Q.

## Change what hangs on the coat stand

Pegs, post and legs are in [coatstand.js](../src/coatstand.js), in metres from the foot of the post. The hats follow their pegs only roughly, so check each one after moving a peg. If the hoodie's peg or anything near it moves, run `npm run hoodie`, which takes about two and a half minutes and gives the same result every time. Then bake.

[coatstand.test.js](../tests/coatstand.test.js) fails if an item leaves its peg, the hoodie touches the floor or turns inside out, or anything reaches past the wall or the footprint. The five views show it only at the edge of a wide window (2 and 3), so walk up to it from the door and from the window.

## Verification for a change

Run from the project root after installing dependencies with `npm ci`.

```sh
npm run bake
npm test
npm run build
npm run dev
```

Use the [development page](http://127.0.0.1:5173) and reopen the generated HTML separately. Wait for artwork to load. Press H to hide the controls for screenshots. Compare using the same viewport and camera preset.

| Key | View | Inspect |
| --- | --- | --- |
| 1 | Entry | Sectional corner, ottoman, coffee table, window heights |
| 2 | Guitar | Neck, bench, cartons, lamp and purifier |
| 3 | TV | Screen proportions, shelving, entry door and hooks |
| 4 | Low view | Match with reference 2329, ottoman edge, cushion seams |
| 5 | Hall | Post, cat, doorway, register and hall depth |

Check movement with WASD, simultaneous forward and sideways input, drag look and Q/E camera height. Inspect the console for errors. On touch devices check that releasing a direction button stops walking.

GitHub runs `npm run format:check`, `npm test` and `npm run build` on every pull request and on pushes to `main`. A push to `main` that passes is then published to GitHub Pages. It cannot bake, because that needs WebGPU, so commit src/baked along with the change that needed it. To fix formatting, run Prettier on the files that `npm run format:check` lists.

The current tests check distances, shadow bounds, selected furniture locations, dimension arithmetic, whether every view starts in free space and can be reached on foot, whether anything floats, whether the clothes hang from their hooks and pegs clear of the walls, and whether the baked light matches the scene. They do not launch a browser, test collision response or verify pixels. Record browser, rendering backend and viewport with visual results. A rendered screenshot alone cannot establish physical accuracy.
