# How the living room was built

The room is a manually modeled Three.js scene. Photographs guided placement, video frames supplied textures, and reported measurements set the scale. The camera can move freely because the furniture has geometry even where the footage showed only one side. Hidden surfaces are estimates.

Start with [the project setup](../README.md) and [architecture map](architecture.md), then follow a change through [the editing checklist](editing.md). [Baking the light](baking.md) explains how the room is lit and when to light it again. The [roadmap](../plans/README.md) covers work still to do. [Techniques for improving fidelity](fidelity-techniques.md) explains what holds the realism back and what would help.

## From the recording to a floor plan

1. **Read the room in two passes.** The first pan in the roughly 64-second recording established wall order, openings, artwork and lights. The lower pass showed where the sectional, cartons, guitar, bench and console meet the floor. Overlapping views helped identify the same objects from different angles. Much of the camera motion was rotation, so depth remained uncertain.
2. **Build a shell.** Place the origin at the floor centre. Looking toward the sectional, +X points right, +Y points up and the TV is behind you at +Z. Each wall has its own group with local +Z facing into the room. The back wall faces +Z, the front rotates by π, and the side walls rotate by ±π/2. Attach windows and art in wall coordinates.
3. **Block out furniture.** Use the helper functions in [src/scene/context.js](../src/scene/context.js). The function `addBox` creates a box from full dimensions. Rounded cushions use RoundedBoxGeometry. The quilt and the throw are stacked folds from [quilt.js](../src/quilt.js), which rest on the seat and have rolled edges and padding between the stitches. Cylinders, scaled spheres, tubes and extruded outlines cover the other shapes. A group acts as the pivot for a whole object. The guitar body, for example, comes from a closed Bézier outline with a separate soundboard, bridge, neck and strings. The hats on the coat stand are curved shells in [coats.js](../src/coats.js). The hoodie is two sewn panels that [hoodie.js](../tools/cloth/hoodie.js) drops onto its peg ahead of time.
4. **Recover surface detail.** Selected video frames were extracted with FFmpeg. Four corners of each useful region were picked by hand and perspective-corrected into rectangular JPEGs. The [eight textures](../src/textures/) include the artwork, quilt, pillow and portrait. The originals are unnecessary for a build. The exact crop coordinates were not preserved in this repository. The quilt is the exception. Its picture was straightened from still 2330 using the corners of the patchwork blocks, and the slow falloff of the lamp was evened out. Its red backing and the argyle throw are drawn textures.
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
| Ottoman and coffee table | Scaled against the sectional in 2329 and 2330 | 1.00 × 0.80 m and 0.55 × 0.90 m |
| Scratching post | Fitted to 2332 using the ceiling height | 0.41 m square base, 0.84 m high |
| Coat stand | Heights scaled against the ceiling in 2351, the rest by eye | 1.68 m to the top of the post |
| Clothes on the hooks | Judged against the hook rail in 2327 and 2334 | Listed in the [main README](../README.md#estimated-clothes-by-the-entry-door) |
| Sofa, doors, offsets and other furniture | Visual estimates | Inspect against new measurements |

A plan point `[x, y, z]` becomes `[x * sx, y, z * sz]` metres. Here `sx = 4.1656 / 5.10` and `sz = 3.9624 / 4.40`. A metre along X therefore occupies about 1.224 plan units. Heights already use metres. When adding an object of known width, identify the world axis first. A side wall's horizontal axis runs along world Z.

The scene root applies the scale. The camera is separate and scales its own position. Movement divides by the horizontal factors to preserve walking speed. The TV width is divided by sx before rendering. The guitar stand and coat stand cancel both horizontal scales before rotating anything. The media stand and scratching post cancel them too, so their parts are written in metres. These exceptions preserve known dimensions. Other objects inherit the grid distortion, so a circular floor rug can appear oval.

## From source to pixels

- [build.js](../tools/build.js) uses esbuild to bundle the scene and imports JPEGs as data URLs. Development serves the source directory and an in-memory bundle on loopback. Refresh after edits. Production replaces the script tag in [index.html](../src/index.html) with the bundle and Three.js license. The resulting HTML can also be hosted.
- The scene creates a perspective camera and Three.js WebGPURenderer. Without navigator.gpu the code explicitly requests WebGL. A GPU initialization error appears in the page output.
- Fabric grain, floorboards, ceiling, rug and TV glass use generated canvas textures seeded via [src/scene/random.js](../src/scene/random.js), so every load is identical. The JPEG panels are lit like other surfaces and brightened by 1.6, because the crops were taken in dim light. Reflections and highlights in a crop remain fixed when the camera moves.
- The clothes on the hooks are grids of points sewn together, dropped from their hooks and left to settle by [garments.js](../tools/cloth/garments.js). Only the final shape is stored, so nothing moves in the room. [cloth.js](../src/cloth.js) turns it into meshes and adds the padding of the quilted jacket.
- A [light map traced by `npm run bake`](baking.md) supplies all diffuse light and shadow. There are no lights in the running scene. Dark glossy surfaces also reflect a picture of the room captured once at startup. AgX tone mapping sets the final exposure. The frame loop tracks input and redraws when the scene is dirty, including after texture loads and resize.
- Walking checks expanded rectangular footprints one axis at a time. This allows sliding along furniture. The camera stays within the room even where the hall is visible.
