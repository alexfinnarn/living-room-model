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

Units are metres. The floor origin is the room centre. Y points up, the sectional is toward negative Z and the entry door is on the negative X wall. See src/dimensions.js for calibration.

### Reported dimensions (approximate)

- Width along TV and sectional walls, 164 in (4.1656 m).
- Length from TV to sectional, 13 ft (3.9624 m).
- Floor to ceiling, 87 in (2.2098 m).
- TV diagonal, 55 in. The active panel assumes 16:9. The bezel is estimated.

The horizontal axes are inferred from the photos. The room uses a 5.10 × 4.40 reference grid mapped to these dimensions. Furniture footprints follow this grid and remain estimates. Heights use metres directly. The guitar retains its 643 mm scale length. The TV panel and guitar bypass horizontal stretching.

Update furniture geometry, block() footprints and lighting proxies together. Verify all five views after edits.

## Documentation and plans

- [Reconstruction and rendering](docs/README.md)
- [SDF lighting, equations and known limitations](docs/sdf-lighting.md)
- [Editing an object and verifying all five views](docs/editing.md)
- [Proposed work and acceptance checks](plans/README.md)
