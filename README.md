# Living room model

A first-person reconstruction from 2326.mp4 and nine still photographs. The hallway is a shallow view beyond the walkable area. The cat is a static model. Run npm ci and npm run build, then open dist/Living-Room.html directly for the bundled version. No server or external assets are required to view it.

![Room](preview.jpg)

## Development

Use Node 22 or 24 and npm. Run these commands from the project root.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173 and refresh after edits. The server builds in memory and listens only on loopback. Run `npm test` to check the distance field and `npm run build` to regenerate the single offline HTML file.

Drag to look, WASD to move, Q/E to adjust height, arrow keys to turn, 1–5 for views and H to hide controls. Touch controls appear on small screens.

## Editing the room

- src/room.js builds the Three.js scene, materials, lighting masks, collisions and camera. The WebGPU renderer can fall back to WebGL 2.
- src/lighting.js uses signed distances to simplified boxes to bake contact shadows and lamp visibility at startup. Visible surfaces are meshes.
- src/index.html holds controls and styles. src/textures contains video-derived artwork and fabric samples.
- build.js bundles assets and Three.js with esbuild. dist is generated.
- Nine approved stills are tracked in references/. Additional captures are ignored by default. The cropped images and preview are private room imagery too. Review before sharing.

## Calibration

Units are metres. The floor origin is the room centre. Y points up, the sectional is toward negative Z and the entry door is on the negative X wall. The initial shell is estimated at 5.10 × 4.40 × 2.48 m. The guitar uses a 0.643 m nut-to-saddle length. Room dimensions remain unverified.

Update wall groups, floor, ceiling, camera limits and shadow masks together when changing dimensions. For furniture, update its geometry, block() footprint and corresponding solids entry together. Check all five camera presets after edits.
