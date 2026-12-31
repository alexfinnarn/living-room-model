# Editing and verifying the scene

## Move the scratching post

Use this as an exercise in a working branch. The example leaves the checked-in scene unchanged.

1. Find the post group in [room.js](../src/room.js). Its centre is at plan X = 1.85, Z = 1.537. Moving it 10 cm toward the room centre along X gives `1.85 - 0.10 / sx`, approximately 1.728. Keep Z unchanged.
2. Update the group's X and the corresponding `block()` call. The footprint uses **full** width and depth. The helper halves them for collision checks and adds a radial shadow patch. The camera adds another 0.128 m of clearance on each side.
3. In [lighting.js](../src/lighting.js) update both boxes at that centre. One represents the narrow column and the other represents the broad base. Their sizes are already **half** extents. This group is attached to the scene. For an object attached to a wall, rotate and translate its local centre into plan coordinates before updating its boxes.
4. Update the post test to probe the new centre. Also probe a point beside the column and verify that it is outside. A point on the old base can still be inside the moved base, so test at column height.
5. Rebuild and inspect the Hall view. Walk toward the post, slide past its sides and check the gap between the base, register and side table. Look for an abandoned dark patch at the old position.

## Verification for a change

Run from the project root after installing dependencies with `npm ci`.

```sh
npm test
npm run build
npm run dev
```

Use the [development page](http://127.0.0.1:5173) and reopen the generated HTML separately. Wait for artwork to load. Press H to hide the controls for screenshots. Compare using the same viewport and camera preset.

| Key | View | Inspect |
| --- | --- | --- |
| 1 | Entry | Sectional corner, window heights, clearance across rug |
| 2 | Guitar | Neck, bench, cartons, lamp and purifier |
| 3 | TV | Screen proportions, shelving, entry door and hooks |
| 4 | Low view | Ground contact, cushion seams and underside gaps |
| 5 | Hall | Post, cat, doorway, register and hall depth |

Check movement with WASD, simultaneous forward and sideways input, drag look and Q/E camera height. Inspect the console for errors. On touch devices check that releasing a direction button stops walking.

The current tests check distances, shadow bounds, selected furniture locations and dimension arithmetic. They do not launch a browser, test collision response or verify pixels. Record browser, rendering backend and viewport with visual results. A rendered screenshot alone cannot establish physical accuracy.
