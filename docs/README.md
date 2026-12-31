# How the living room was built

The room is a manually modeled Three.js scene. Photographs guided placement, video frames supplied textures, and reported measurements set the scale. The camera can move freely because the furniture has geometry even where the footage showed only one side. Hidden surfaces are estimates.

Start with [the project setup](../README.md), then follow a change through [the SDF lighting pass](sdf-lighting.md) and [the editing checklist](editing.md). The [roadmap](../plans/README.md) covers work still to do.

## From the recording to a floor plan

1. **Read the room in two passes.** The first pan in the roughly 64-second recording established wall order, openings, artwork and lights. The lower pass showed where the sectional, cartons, guitar, bench and console meet the floor. Overlapping views helped identify the same objects from different angles. Much of the camera motion was rotation, so depth remained uncertain.
2. **Build a shell.** Place the origin at the floor centre. Looking toward the sectional, +X points right, +Y points up and the TV is behind you at +Z. Each wall has its own group with local +Z facing into the room. The back wall faces +Z, the front rotates by π, and the side walls rotate by ±π/2. Attach windows and art in wall coordinates.
3. **Block out furniture.** Use the helper functions in [room.js](../src/room.js). The function `b` creates a box from full dimensions. Rounded cushions use RoundedBoxGeometry. Cylinders, scaled spheres, tubes and extruded outlines cover the other shapes. A group acts as the pivot for a whole object. The guitar body, for example, comes from a closed Bézier outline with a separate soundboard, bridge, neck and strings.
4. **Recover surface detail.** Selected video frames were extracted with FFmpeg. Four corners of each useful region were picked by hand and perspective-corrected into rectangular JPEGs. The [eight textures](../src/textures/) include the artwork, quilt, pillow and portrait. The originals are unnecessary for a build. The exact crop coordinates were not preserved in this repository.
5. **Review against stills.** The [nine reference images](../references/README.md) clarified the open hall, media shelves, ceiling tile pattern, floor register, scratching post and cat. They are human review references. No camera poses or dense point cloud were recovered. The hall ends in a shallow set and the cat is stationary.
6. **Calibrate and revisit the views.** Start with the reported room envelope and TV diagonal, then judge clearances, sight lines and scale against the guitar and nearby furniture. The five presets are inspection views, not calibrated matches to the photos.

## Measurements and coordinates

[dimensions.js](../src/dimensions.js) keeps the original 5.10 × 4.40 layout grid while converting it to physical dimensions. The width axis follows the TV wall by assumption.

| Quantity | Basis | Model value |
| --- | --- | --- |
| Width | Approx. 164 inches | 4.1656 m |
| Depth | Approx. 13 feet | 3.9624 m |
| Ceiling | Approx. 87 inches | 2.2098 m |
| Active TV area | 55-inch diagonal, assumed 16∶9 | About 1.218 × 0.685 m |
| Guitar | Fender CD-100CE nominal nut-to-saddle length | 0.643 m |
| Sofa, doors, offsets and other furniture | Visual estimates | Inspect against new measurements |

A plan point `[x, y, z]` becomes `[x * sx, y, z * sz]` metres. Here `sx = 4.1656 / 5.10` and `sz = 3.9624 / 4.40`. A metre along X therefore occupies about 1.224 plan units. Heights already use metres. When adding an object of known width, identify the world axis first. A side wall's horizontal axis runs along world Z.

The scene root applies the scale. The camera is separate and scales its own position. Movement divides by the horizontal factors to preserve walking speed. The TV width is divided by sx before rendering. The guitar stand cancels both horizontal scales before rotating the guitar. These exceptions preserve known dimensions. Other objects inherit the grid distortion, so a circular floor rug can appear oval.

## From source to pixels

- [build.js](../build.js) uses esbuild to bundle the scene and imports JPEGs as data URLs. Development serves the source directory and an in-memory bundle on loopback. Refresh after edits. Production replaces the script tag in [index.html](../src/index.html) with the bundle and Three.js license. The resulting HTML can also be hosted.
- The scene creates a perspective camera and Three.js WebGPURenderer. Without navigator.gpu the code explicitly requests WebGL. A GPU initialization error appears in the page output.
- Fabric grain, floorboards, ceiling, rug and TV glass use generated canvas textures. Some use Math.random, so two loads can differ. The JPEG panels use unlit MeshBasicMaterial to preserve their source colours. Reflections and highlights in a crop remain fixed when the camera moves.
- Point and hemisphere lights shade the mesh materials. The separate [SDF pass](sdf-lighting.md) adds static floor and wall darkening. The frame loop tracks input and redraws when the scene is dirty, including after texture loads and resize.
- Walking checks expanded rectangular footprints one axis at a time. This allows sliding along furniture. The camera stays within the room even where the hall is visible.
