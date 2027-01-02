# Baking the light

The running room has no lamps. All of its light and shadow was worked out ahead of time by tracing rays, then saved as an image that the room wraps over its surfaces. That step is the bake. It is slow and needs a capable GPU, but the finished room only reads files, so it opens quickly and works without WebGPU.

## When to bake

| Change | Bake? |
| --- | --- |
| Move, resize, add or remove an object, or change a plain colour | Yes. `npm test` fails until you do |
| Change a lamp's colour or power | Yes. `npm test` fails until you do |
| Change a picture, or the colour or pattern of a drawn texture such as the sofa fabric, wood or floor | Yes, but `npm test` **does not notice** |
| Change settings in [bake.js](../tools/bake/bake.js) or [filter.js](../tools/bake/filter.js) | Yes, but `npm test` **does not notice** |
| Change exposure, roughness, reflections, camera views, movement or footprints | No |

## Run it

```sh
npm run bake
```

1. Open the address it prints, `http://127.0.0.1:5174`, in a browser with WebGPU, such as Chrome. Use that exact address, because the server refuses results from `localhost`.
2. Keep the tab in front until it says **Saved to src/baked**. This takes about 85 seconds on the development Mac. The command then stops by itself.
3. Run `npm test` and `npm run build`, then inspect the views as described in [the editing checklist](editing.md#verification-for-a-change).
4. Commit src/baked together with the change that needed it. GitHub checks that they match but cannot bake.

Nothing in src/baked changes until the whole result has arrived, so a failed or closed bake leaves the old light in place.

### Quick previews

Add `?samples=64` to the address for a rougher result in about 17 seconds. It is useful while placing furniture or adjusting lamps. `npm test` accepts a preview, so before committing check that [lightmap.json](../src/baked/lightmap.json) says `"samples":640`.

Two bakes of the same room are not identical because the ray tracer is random, so lightmap.webp and its scale change slightly every time. layout.bin, scene.json, and all procedural canvas textures stay the same.

## Adjust the lamps

A lamp is any mesh whose material comes from `glow(colour, power, shown)` in [src/scene/context.js](../src/scene/context.js). The bake treats every unlit `MeshBasicMaterial` as a light, so use `glow` for those.

- **power** is how strongly it lights the room during the bake.
- **shown** is how bright the lamp itself looks in the finished room. It does not change the light it gives.

| Source | Power | Basis |
| --- | --- | --- |
| Floor lamp shades and bulbs | 17, named `LAMP` | Does most of the work, which matches the direction of the antenna's shadow in reference 2334 |
| Disc on the ceiling | 11 | A guess that keeps the far side readable |
| Small source in the hall | 9 | A guess |
| Candle on the side table | 3 | A guess |
| Purifier light and cat's eyes | 1 | Too small to matter |

The ceiling disc and hall source are listed in `bakeOnly`. They light the bake and are never drawn.

If the whole room is too dark or too bright, change `toneMappingExposure` in [room.js](../src/room.js) instead. It needs no bake.

## How it works

[server.js](../tools/bake/server.js) is a small server that only this computer can reach. It sends the browser the page in tools/bake/ and saves what comes back. The browser does the rest.

1. **Load the same scene as the room.** Both import scene.js, so there is no second copy to keep in step.
2. **Unwrap.** Every lit mesh gets its own patch in one 2048 × 2048 image, like flattened cardboard. That gives about 75 texels per metre. A texel is one pixel of that image, about 13 mm across on a surface. A mesh with `geometry.userData.flat`, such as the clothes and hats, brings its own flat pieces, and [flat.js](../tools/bake/flat.js) places them. Without that, folded cloth would break into thousands of tiny patches.
3. **Simplify the colours.** The tracer reads one colour per material, so each texture is replaced by its average. Reflected light is capped at 90%.
4. **Trace the bounces.** Light spreads through the room for 5 rounds and is kept in a smaller 1024 cache. This is what lets the floor tint the wall beside it.
5. **Trace the final light.** Each texel gathers 640 samples of 2 rays.
6. **Clean up.** Stray texels are pulled toward the median of their neighbours. Three smoothing passes follow. They stay on one surface and stop at shadow edges.
7. **Fill the gaps.** Each patch grows 8 texels outward so compression does not pull darkness in from its edges.
8. **Save.** The light is divided by a scale so bright areas fit in an ordinary image. The few brightest texels, next to the bulbs, are clipped.

### Files in src/baked

| File | Size | Holds |
| --- | --- | --- |
| lightmap.webp | About 300 KB | The light, divided by `scale` |
| layout.bin | About 370 KB | Where each triangle sits in the image, compressed |
| lightmap.json | Tiny | `scale`, image size and sample count |
| scene.json | About 34 KB | Position, colour and power of every mesh at the time. Only the tests read it |

The layout is saved because unwrapping again in another browser could round differently and shift the shadows.

### In the finished room

`illuminate()` in room.js attaches the layout and image to the meshes. Each material multiplies the light by its own colour. If the number of meshes or the number of points in any mesh has changed, the room logs a warning and uses one plain light instead. A mesh that was only **moved, resized or recoloured** still fits, so its old light stays without a warning. The test for stale light exists to catch that.

A light map has no reflections. Materials listed in `glossy` mirror a picture of the room taken once at startup.

## When it goes wrong

| Symptom | Cause and fix |
| --- | --- |
| `Could not save lightmap.webp` | The page was opened at `localhost`. Use `http://127.0.0.1:5174` |
| `EADDRINUSE` | Another bake is still waiting. Finish it or stop it with Ctrl+C |
| `This browser has no WebGPU` | Use a browser with WebGPU, such as Chrome |
| `The room does not fit the light map` | Too many surfaces for one image. Remove hidden meshes, or raise `size` in tools/bake/bake.js |
| `Light map does not match the room` | The traced positions do not line up with the scene. Look for a change in the Three.js add-ons |
| `arg.setup is not a function` | `three-mesh-bvh` is newer than 0.9.18. Version 0.10.1 fails this way, so the project pins 0.9.18 |
| The GPU device is lost | Each step asks for too much. A 4096 image with 8 rays and 4 samples per step did this. Keep one sample of 2 rays |
| White speckle | A small, bright lamp almost touching a surface. Few rays find it. Move it away, make it larger or face it into the room |
| `npm test` says the scene changed after the bake | Bake again |

The bake reads two private fields of `LightMapper` in Three.js 0.188.0, `_renderTarget` and `_guides`, because there is no public way to get the result. Bake and compare all five views after any Three.js upgrade.

## Limits

- The light is fixed. A door that opens or a lamp that switches off would need another bake or a different technique.
- Shadows finer than about 13 mm are lost. Many texels are spent on surfaces hidden inside furniture.
- Lamp strengths were tuned by eye, not measured.
