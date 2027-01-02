# Living room model

A first-person reconstruction from 2326.mp4 and nine still photographs. The hallway is a shallow view beyond the walkable area. Run npm ci and npm run build, then open dist/Living-Room.html directly for the bundled version. No server or external assets are required to view it. Every push to main also publishes the same file to GitHub Pages once the checks pass, if Pages is turned on for the repository.

![Room](docs/preview.jpg)

## Development

Use Node 22 or 24 and npm. Run these commands from the project root.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173 and refresh after edits. The server builds in memory and listens only on loopback. Run `npm test` to check the scene, `npm run build` to regenerate the single offline HTML file, and `npm run test:browser` to verify the built file in headless Chrome (pass `-- --out <dir>` to save the five views as PNGs). `npm run views` [compares the five views](docs/editing.md#compare-pictures-before-and-after) with saved pictures, using Playwright.

The light in the room is computed ahead of time. After moving, resizing or recolouring anything, or changing a lamp, run `npm run bake` and open the address it prints in a browser with WebGPU, such as Chrome. It takes about 85 seconds, saves to src/baked and stops. `npm test` fails while the saved light is out of date, but it does not notice changes to pictures or drawn textures. See [Baking the light](docs/baking.md).

Look around, or play as a person in pajamas or as the cat, with the icons at the top right. Esc or the gear opens the options, which list every key. On a phone there is a thumbstick.

| | Keys |
| --- | --- |
| Look around | WASD to walk, drag to look, Q and E for height, 1 to 5 for views |
| Person or cat | W and S to walk, A and D to turn, Shift to run, Space to jump, V for the next camera, wheel to zoom |
| Person | R to sit down nearby, feet up if possible, and R again to get up |
| Anywhere | C for who to play, F for cat furniture, H to hide the icons |

The address names both choices, so `#cat=behind&as=cat` opens the room as the cat with the ramp in place. To get her up it, walk along the wall behind the end table. A little farther out, she climbs into the table's open shelf instead.

## Editing the room

- src/scene.js assembles the room from modular builders in src/scene/ (context.js, random.js, shell.js, seating.js, entry.js, corners.js, media-wall.js, floor-details.js).
- src/coats.js shapes the hats, helmet and hoodie on the coat stand, with procedural textures in src/scene/coat-textures.js. src/coatstand.js holds its post, pegs and legs.
- tools/cloth/hoodie.js works out how the hoodie hangs and saves it to src/hoodie.json. Run `npm run hoodie` after changing the pattern or the pegs, then bake.
- src/quilt.js shapes folded cloth, such as the quilt and the throw on the sectional.
- src/room.js loads the baked light and handles the camera and movement. The WebGPU renderer can fall back to WebGL 2.
- tools/bake/ traces the light. Its server.js sends bake.js to the browser and saves the result. src/baked holds the result, and src/lightmap.js attaches it to the scene.
- tools/cloth/garments.js works out how the clothes by the entry door hang. src/cloth holds the result, and src/cloth.js turns it into meshes.
- src/cat-furniture.js draws cat furniture to try out, such as a [ramp behind the couch](docs/cat-furniture.md). It is not part of the baked room.
- src/play/ lets someone play as a character. body.js stops a body at whatever is drawn, seat.js finds somewhere to sit, figures.js draws the characters and controls.js ties them to the page. The container project has the same folder.
- src/seats.js says what is for sitting on.
- src/index.html is the page. src/textures contains video-derived artwork and fabric samples.
- tools/build.js bundles assets and Three.js with esbuild. dist is generated.
- Nine approved stills are tracked in references/. Additional captures are ignored by default. The cropped images and preview are private room imagery too. Review before sharing.

## Calibration

Units are metres. The floor origin is the room centre. Y points up, the sectional is toward negative Z and the entry door is on the negative X wall. See src/dimensions.js for calibration.

### Living room · reported dimensions (approximate)

- Width along TV and sectional walls, 164 in (4.1656 m).
- Length from TV to sectional, 13 ft (3.9624 m).
- Floor to ceiling, 87 in (2.2098 m).
- TV diagonal, 55 in. The active panel assumes 16:9. The bezel is estimated.

### Sectional and end table · reported measurements

Along the window wall, from the corner with the right wall.

- End of the sectional, 107 in (2.7178 m).
- End of the end table, 129 in (3.2766 m). It is 20 in (0.508 m) wide, which leaves 2 in between the two.
- Gap behind the sectional, at least 5 in (0.127 m).

The layout of its cushions follows references 2329 and 2330 and calibration photos 2347 and 2350. Where the seams fall is estimated. The coffee table moved 6 cm toward the TV to clear it, and the depth of the window sill behind it is a guess.

### Music room · reported measurements

The second room measures 115 in wide (2.9210 m), 151 in long (3.8354 m) and 93 in high (2.3622 m). These are local dimensions for the planned extension. Its orientation and doorway position relative to the hall remain unconfirmed.

### Hallway · approximate length

The reported length is about 77 in (1.96 m). The width and doorway offsets remain unconfirmed. The current scene still uses a shallow passage.

### Estimated living room furniture

- Ottoman, 1.00 × 0.80 m and 0.50 m high.
- Coffee table, 0.55 × 0.90 m and 0.45 m high.
- Media stand, 1.47 × 0.40 m and 0.59 m high.
- Scratching post, 0.41 m square base and 0.84 m high, with a 0.146 m square column.
- Coat stand, 1.68 m to the top of the post, with legs reaching 0.24 m from its centre.

The ottoman and coffee table were scaled against the sectional in references 2329 and 2330. The front of each is outside the photos, so depth is the least certain. The media stand was scaled against the TV and the walls in references 2348 and 2349, and its depth is the least certain too. The post was fitted to reference 2332 using the ceiling height, to within about 2 cm. In that photo it stands about 0.18 m closer to the hall wall than in the model, where the doorways and floor register around it are also placed differently. These sizes and positions are named in src/dimensions.js, and the scene, footprints and distance field all read them from there.

Heights on the coat stand were scaled from calibration photo 2351 using the measured ceiling. Its place in the room, the depth of each peg, the sizes of the hats and hoodie, and every side the photos do not show are estimates. The print and badges were redrawn by eye.

### Estimated clothes by the entry door

Lengths run from the base of the neck to the hem, and sleeves from the armhole to the cuff.

- Maroon hoodie on hook 1, 0.66 m long with 0.60 m sleeves.
- Black quilted jacket on hook 3, 0.62 m long with 0.50 m sleeves.
- Black hooded softshell on hook 4, 0.52 m long with 0.45 m sleeves.

They were judged against the hook rail in references 2327 and 2334. Nothing was measured, and the sides facing the wall are guesses. Their sizes are set in tools/cloth/garments.js.

The horizontal axes are inferred from the photos. The room uses a 5.10 × 4.40 reference grid mapped to these dimensions. Furniture footprints follow this grid and remain estimates. Heights use metres directly. The guitar retains its 643 mm scale length. The TV panel, media stand, coat stand, scratching post and guitar bypass horizontal stretching.

Update furniture geometry and addObstacle() footprints together, then bake again. Verify all five views after edits.

## Documentation and plans

- [Architecture and module map](docs/architecture.md)
- [Reconstruction and rendering](docs/README.md)
- [Baking the light](docs/baking.md)
- [Earlier SDF lighting, equations and known limitations](docs/sdf-lighting.md)
- [Editing an object and verifying all five views](docs/editing.md)
- [Cat furniture to try out](docs/cat-furniture.md)
- [Testing a model by using it](docs/testing-with-model-users.md), shared with the shipping container project
- [Techniques for improving fidelity](docs/fidelity-techniques.md)
- Skills for [building](.agents/skills/build-3d-scene/SKILL.md) and [refining](.agents/skills/refine-3d-scene/SKILL.md) a 3D scene, and [the experiments that test them](plans/04-refine-3d-scene.md)
- [Proposed work and acceptance checks](plans/README.md)
