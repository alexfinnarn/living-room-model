# Living room model

A first-person reconstruction from 2326.mp4 and nine still photographs. The hallway is a shallow view beyond the walkable area. The cat is a static model. Run npm ci and npm run build, then open dist/Living-Room.html directly for the bundled version. No server or external assets are required to view it.

![Room](preview.jpg)

## Development

Use Node 22 or 24 and npm. Run these commands from the project root.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173 and refresh after edits. The server builds in memory and listens only on loopback. Run `npm test` to check the scene and `npm run build` to regenerate the single offline HTML file.

The light in the room is computed ahead of time. After moving, resizing or recolouring anything, or changing a lamp, run `npm run bake` and open the address it prints in a browser with WebGPU, such as Chrome. It takes about 85 seconds, saves to src/baked and stops. `npm test` fails while the saved light is out of date, but it does not notice changes to pictures or drawn textures. See [Baking the light](docs/baking.md).

Drag to look, WASD to move, Q/E to adjust height, arrow keys to turn, 1–5 for views and H to hide controls. Touch controls appear on small screens.

## Editing the room

- src/scene.js builds the Three.js scene, materials, lamps and collision footprints.
- src/room.js loads the baked light and handles the camera and movement. The WebGPU renderer can fall back to WebGL 2.
- bake.js and bake/ trace the light. src/baked holds the result, and src/lightmap.js attaches it to the scene.
- src/lighting.js describes the furniture as signed distances to simplified boxes. The room no longer draws with it. The tests still use it.
- src/index.html holds controls and styles. src/textures contains video-derived artwork and fabric samples.
- build.js bundles assets and Three.js with esbuild. dist is generated.
- Nine approved stills are tracked in references/. Additional captures are ignored by default. The cropped images and preview are private room imagery too. Review before sharing.

## Calibration

Units are metres. The floor origin is the room centre. Y points up, the sectional is toward negative Z and the entry door is on the negative X wall. See src/dimensions.js for calibration.

### Living room · reported dimensions (approximate)

- Width along TV and sectional walls, 164 in (4.1656 m).
- Length from TV to sectional, 13 ft (3.9624 m).
- Floor to ceiling, 87 in (2.2098 m).
- TV diagonal, 55 in. The active panel assumes 16:9. The bezel is estimated.

### Music room · reported measurements

The second room measures 115 in wide (2.9210 m), 151 in long (3.8354 m) and 93 in high (2.3622 m). These are local dimensions for the planned extension. Its orientation and doorway position relative to the hall remain unconfirmed.

### Hallway · approximate length

The reported length is about 77 in (1.96 m). The width and doorway offsets remain unconfirmed. The current scene still uses a shallow passage.

### Estimated living room furniture

- Ottoman, 1.00 × 0.80 m and 0.50 m high.
- Coffee table, 0.55 × 0.90 m and 0.45 m high.

Both were scaled against the sectional in references 2329 and 2330. The front of each is outside the photos, so depth is the least certain. Their sizes and positions are named in src/dimensions.js, and the scene, footprints and distance field all read them from there.

The horizontal axes are inferred from the photos. The room uses a 5.10 × 4.40 reference grid mapped to these dimensions. Furniture footprints follow this grid and remain estimates. Heights use metres directly. The guitar retains its 643 mm scale length. The TV panel and guitar bypass horizontal stretching.

Update furniture geometry, block() footprints and lighting proxies together, then bake again. Verify all five views after edits.

## Documentation and plans

- [Reconstruction and rendering](docs/README.md)
- [Baking the light](docs/baking.md)
- [Earlier SDF lighting, equations and known limitations](docs/sdf-lighting.md)
- [Editing an object and verifying all five views](docs/editing.md)
- [Techniques for improving fidelity](docs/fidelity-techniques.md)
- Skills for [building](.agents/skills/build-3d-scene/SKILL.md) and [refining](.agents/skills/refine-3d-scene/SKILL.md) a 3D scene, and [the experiments that test them](plans/04-refine-3d-scene.md)
- [Proposed work and acceptance checks](plans/README.md)
