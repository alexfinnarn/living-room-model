# Architecture

How the codebase is organized, how data flows from source files to the offline HTML bundle, and the invariants to keep in mind when editing.

## Repository map

| Path | Purpose |
| --- | --- |
| `src/room.js` | Browser entry point: WebGPU/WebGL 2 renderer, lightmap & reflection capture, camera presets, keyboard/pointer/touch movement |
| `src/scene.js` | Thin orchestrator that builds the scene in a fixed order and exports `scene`, `loading`, `bakeOnly`, `obstacles`, `glossy`, `lit`, `views`, and `free` |
| `src/scene/context.js` | Shared scene state, material palette, artwork loader, deterministic `texture()`/`grain()` helpers, `glow()`, descriptive geometry builders, and `addObstacle()` |
| `src/scene/random.js` | Deterministic Park–Miller PRNG (`createRandom`) so procedural canvas textures are identical on every load |
| `src/scene/shell.js` | Walls, baseboards, acoustic ceiling tiles, plank floor, framed artwork, blinds, entry door, right hallway, and closet doorway |
| `src/scene/seating.js` | Sectional sofa, folded quilt, argyle throw, teal cover & pillow, ottoman, and coffee table |
| `src/scene/entry.js` | Window bench, cat pillow, coat stand (delegates hats/hoodie to `src/coats.js`), air purifier, and acoustic guitar |
| `src/scene/corners.js` | Both nightstands, bake-only ceiling fill disc, floor lamp, stereo stack, and stacked cartons |
| `src/scene/media-wall.js` | Two-bay media stand & props, TV, tall carton, antenna, hook rail, and draped garments (`src/cloth/*.bin`) |
| `src/scene/floor-details.js` | Exercise mat, foam roller, bench braces, shoe rack, shoes, round rug, scratching post, floor register, and cat |
| `src/scene/coat-textures.js` | Procedural canvas drawing routines for the hats, helmet, feathers, and hoodie |
| `src/dimensions.js` | Measured room dimensions, legacy `sx`/`sz` scale factors, shared `entryHooks`, and estimated furniture sizes |
| `src/coats.js`, `src/coatstand.js` | Parametric hat/helmet geometry and coat stand peg/leg dimensions |
| `src/cloth.js`, `src/quilt.js` | Binary cloth loader (with `userData.flat` UVs) and folded quilt geometry builder |
| `src/lightmap.js` | Delta/gzip UV1 layout packer/applier and `signature()` stale-light detector |
| `tools/bake/` | Local HTTP server and WebGPU ray-traced radiosity baker writing `src/baked/*` |
| `tools/cloth/garments.js`, `tools/cloth/hoodie.js` | Offline cloth simulations writing `src/cloth/*.bin` and `src/hoodie.json` |
| `tests/` | Node unit and BVH geometry tests (`npm test`) plus headless Chrome e2e test (`tests/browser.js`, `npm run test:browser`) and Playwright picture comparison (`tests/views.spec.js`, `npm run views`) |
| `docs/`, `plans/` | Documentation, calibration notes, and experiment plans |
| `.agents/skills/` | `build-3d-scene` and `refine-3d-scene` skills and `scene` CLI (symlinked at `.claude/skills`) |

## Scene assembly order and baked light

`src/baked/layout.bin` stores pre-packed UV1 lightmap coordinates indexed by mesh position in `scene.traverse()`, and `src/baked/scene.json` records each mesh's world bounding box, base color, and emitter power.

Because of this:

- Keep the builder call order in [src/scene.js](../src/scene.js) (`buildShell` → `buildSeating` → `buildEntry` → `buildCorners` → `buildMediaWall` → `buildFloorDetails`) and mesh creation order within each module unchanged when refactoring.
- After any change that moves, resizes, adds, removes, or recolors a mesh or lamp, run `npm run bake` so `src/baked/*` matches the scene again. `npm test` checks this via `signature()`.

## Coordinate systems

- **Units:** metres. `Y` points up, the sectional is toward `-Z`, the TV/entry-hook wall is at `+Z`, and the entry door is on the `-X` wall.
- **Legacy plan grid:** the scene root applies `scene.scale.set(sx, 1, sz)` mapping a `5.10 × 4.40` plan grid to the supplied `164 × 156 in` room interior (`sx = width / 5.1`, `sz = length / 4.4`). Heights already use metres.
- **True-scale sub-assemblies:** calibrated objects (guitar, coat stand, media stand, scratching post, clothes on hooks) cancel horizontal scaling on their local group (`scale.set(1 / sx, 1, 1 / sz)`, or swapped `1 / sz, 1, 1 / sx` when mounted on a side wall) so their children are authored directly in metres.
- **Wall-local axes:** each wall group in `shell.js` places local `+Z` pointing into the room (`back` at `-2.2`, `front` rotated `π` at `+2.2`, `left` rotated `+π/2` at `-2.55`, `right` rotated `-π/2` at `+2.55`).

## Pipelines

1. **Development & production build (`tools/build.js`):** esbuild bundles `src/room.js` with textures as data URLs and `.bin` files as byte arrays. `npm run dev` serves `src/` on `http://127.0.0.1:5173`; `npm run build` inlines the minified bundle and Three.js license into `dist/Living-Room.html`.
2. **Offline cloth draping (`tools/cloth/garments.js`, `tools/cloth/hoodie.js`):** XPBD cloth solvers run in Node and save settled vertex positions to `src/cloth/*.bin` (`npm run drape`) and `src/hoodie.json` (`npm run hoodie`).
3. **WebGPU radiosity baking (`tools/bake/`):** runs in a WebGPU browser via `npm run bake`, unwraps lightmap UVs (flattening marked cloth via `tools/bake/flat.js`), traces multi-bounce GI, denoises with `tools/bake/filter.js`, and writes `src/baked/*`.
4. **Runtime viewer (`src/room.js`):** initializes `WebGPURenderer` (falling back to WebGL 2), loads `layout.bin` and `lightmap.webp`, captures a single `CubeCamera` reflection map for `glossy` materials, and renders on demand.

## Adding or editing an object

1. Put measured or estimated dimensions in [src/dimensions.js](../src/dimensions.js) (or a dedicated module like `src/coatstand.js`), separating measured facts from estimates.
2. Add or edit geometry in the matching `src/scene/*.js` module using the helpers from `context.js`. Keep every procedural texture seeded with a unique integer seed.
3. Update its collision footprint with `addObstacle(x, z, fullWidth, fullDepth)` in plan coordinates.
4. Add or update invariant tests in `tests/` (support, clearances, dimensions).
5. Run `npm run bake`, then `npm test`, `npm run build`, and inspect all five views.
