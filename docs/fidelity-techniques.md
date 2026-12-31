# Techniques for improving fidelity

What makes the room look less real than the [reference photos](../references/README.md), and which techniques address each cause. Reviewed 30 December 2026 against Three.js 0.188.0, the installed version. Baked light, tone mapping and reflections on dark surfaces are in the scene. The other techniques are proposals. The [roadmap](../plans/README.md) still sets the order for lighting and calibration work.

## What the comparison showed

All five presets were compared with the nine photos before any changes. The light, tone mapping and missing furniture have since been addressed.

| Gap | Visible in | Cause in the code | Technique |
| --- | --- | --- | --- |
| Flat light, objects seem to float | All views | No light casts shadows. Only the floor and walls receive the SDF masks | [Baked light](#1-light-the-room-by-tracing-rays) |
| Burnt-out patches on ceiling and wall by the lamp | Entry, Low view | Point lights close to surfaces, no tone mapping | [Tone mapping](#2-tone-mapping) |
| Fabric, wood and paint look like plastic | Sectional, rug, blanket | Colour textures only. No normal, bump or roughness maps | [Surface functions](#3-surfaces-from-math-functions) |
| Quilt and blanket are stiff slabs, cushions are identical | Entry, Low view | Rounded boxes | [Shape functions](#4-shapes-from-math-functions) |
| Prints are blurry, one has glare painted in | Entry, Hall | Video crops from 150 × 200 to 544 × 274 pixels, drawn unlit | [New photographs](#5-photographs-for-things-that-are-specific) |
| Cartons, cat and clothing look like stand-ins | Guitar, TV, Hall | Hand-placed primitives | [Photographs or capture](#5-photographs-for-things-that-are-specific) |
| Furniture was missing | Entry | The dark coffee table in 2330 and the large ottoman in 2329 were not modeled | Added 30 December 2026 |

## Is it all math functions?

Partly. Functions are a good fit when a thing follows a **rule**. They are a poor fit when it has a specific **identity**.

| Good fit | Poor fit |
| --- | --- |
| Light, soft shadows, reflections | A particular painting or printed carton |
| Wood grain, weave, plaster, ceiling stipple | This quilt's actual patchwork |
| Braided rug, blinds, sisal on the post | The cat, the coats on the hooks |
| Cushion bulge, cloth drape | Clutter on the console |

The room already uses functions in this way: [distance fields](sdf-lighting.md) for contact shadows, a Bézier outline for the guitar and `2 ** (-i / 12)` for its fret spacing.

## 1. Light the room by tracing rays

It affects every object at once. The light reaching a point is the sum of light arriving from every direction above it.

```text
E(p, n) = ∫ L(p, ω) max(0, n · ω) dω
```

A bake estimates this by casting many rays from each surface point, then stores the result in a texture called a light map. Soft shadows, contact darkening and colour bouncing off the floor all come from the same sum. It replaced the SDF masks and the radial patches from `block()`.

Three.js 0.188 includes the parts as add-ons: `unwrapUVs`, `RayTracedRadiosity` and `LightMapper`.

**Status: in use.** `npm run bake` serves [bake.js](../bake/bake.js) on loopback. A browser with WebGPU traces the light and sends back the files in src/baked. The finished room only reads those files, so it also works on the WebGL fallback.

1. Average each image to one colour, because the tracer ignores texture maps.
2. Give all 558 lit meshes space in one 2048 × 2048 light map, at about 75 texels per metre.
3. Trace 5 rounds of bounces into a smaller cache, then 640 samples of 2 rays for each texel.
4. Hold stray texels near the median of their neighbours, then smooth along each surface while stopping at shadow edges.
5. Save the light as WebP, divided by a scale so bright areas fit. Save the light map coordinates too, because packing them again in another browser could round differently.

| Measure | Value |
| --- | --- |
| Bake time on the development Mac, headless Chrome | About 80 s |
| Light map and coordinates | About 0.3 MB and 0.25 MB |
| Offline HTML file | 2.0 MB, previously 1.2 MB |
| Time to first view, WebGPU and WebGL | About 0.35 s and 1.4 s |
| Largest average difference between WebGPU and WebGL in the five views | 0.7% |

**Lights.** The floor lamp does most of the work, which matches the direction of the antenna's shadow in 2334. A weak disc on the ceiling and a small source in the hall are guesses that keep the far side readable. They exist only during the bake. Change their strength in [scene.js](../src/scene.js).

**What went wrong on the way**

- `three-mesh-bvh` 0.10.1 fails with `arg.setup is not a function`. The project pins 0.9.18.
- Large steps lose the GPU device. A 4096 map with 8 rays and 4 samples per step did. One sample of 2 rays per step is stable.
- A small bright light almost touching a surface makes a tiny intense spot that few rays find, which shows as white speckle.

**Limits**

- Light is fixed. Anything that moves needs another bake, and `npm test` fails until it is done.
- `MeshBasicMaterial` surfaces count as light sources. Use the `glow` helper for them.
- A light map holds no reflections. Materials listed in `glossy` reflect a picture of the room taken once from its centre, so reflections on the TV are only roughly placed.
- Shadows finer than about 13 mm are lost. Many texels are spent on surfaces hidden inside furniture.

**Alternatives.** `GTAONode` adds contact darkening and `SSGINode` adds bounce light on every frame. They need no bake, but see only what is on screen and cost time while moving. `LightProbeGrid` stores coarse light through the room's volume, which suits objects that move.

## 2. Tone mapping

**Status: in use**, with AgX at exposure 2.8. Exposure can change without another bake. Lamps are far brighter than a screen can show, so without a curve the bright areas clip to flat white. A simple curve shows the idea.

```text
display = x / (1 + x)
```

Three.js provides `AgXToneMapping` and `ACESFilmicToneMapping` through `renderer.toneMapping`. Set exposure against one photo and keep it fixed while comparing other changes.

## 3. Surfaces from math functions

Three.js can evaluate patterns on the GPU for each pixel, so they stay sharp up close and add almost nothing to the file. The building blocks in `three/tsl` include `mx_noise_float`, `mx_fractal_noise_float`, `mx_worley_noise_float`, `triplanarTexture` and `bumpMap`.

Fractal noise adds layers of noise, each finer and fainter than the last.

```text
fbm(p) = Σ noise(2^i p) / 2^i
```

| Surface | Height or pattern | Also vary |
| --- | --- | --- |
| Wood floor | `rings = fract(k * (x + a * fbm(p)))`, with p stretched along the plank | Colour per plank, roughness along the grain |
| Sectional weave | `max(abs(sin(u)), abs(sin(v)))` with alternate threads offset | Sheen, using `MeshPhysicalMaterial` |
| Painted wall | Low-amplitude `fbm(p)` | Roughness only slightly |
| Ceiling tile | Worley noise for the pits, a staggered grid for the seams | Small height change per tile |
| Braided rug | Two strands offset by half a turn along each ring | Colour by radius, as now |

Use each pattern three ways: for colour, for bump and for roughness. Bump and roughness matter most, because they change how the surface responds to light. The present textures vary colour alone.

Work in metres, using world position or correctly scaled UVs. The scene root stretches X and Z by different amounts, which also makes the round rug oval. Replacing `Math.random` with `hash` of a position makes every load identical, which [plan 01](../plans/01-lighting-tests.md) needs for screenshots.

## 4. Shapes from math functions

- **Cushions.** Push the top face outward by `h * (1 - u²) * (1 - v²)`, for u and v from −1 to 1. Add low-frequency noise with a different seed for each cushion, then a thin tube along the seam for piping.
- **Quilt and blanket.** Simulate a grid of points once during development. Move each point under gravity, restore the distance to its neighbours, then push it out of the sofa using a distance field.

  ```text
  next = p + (p - previous) * damping + gravity * dt²
  if d(next) < thickness: next += normal * (thickness - d(next))
  ```

  The existing `distance()` covers the sectional with coarse boxes in plan coordinates. Draping needs a closer seat and arm shape, in metres. Save the settled mesh rather than simulating on load.
- **Bevels.** Sharp box edges catch no highlights. Small radii on furniture, trim and cartons help once the light is right.

Update `block()` footprints and lighting proxies with any shape change, as described in [the editing checklist](editing.md).

## 5. Photographs for things that are specific

Functions cannot recover what the quilt or cartons look like. These need better source images.

- Photograph each print, the quilt and the carton faces square-on, in even light, without flash or lamp glare. The woods print needs this most, since its reflection is part of the image. Light the new images as normal materials.
- For furniture shape, single-photo tools such as [SAM 3D Objects](https://github.com/facebookresearch/sam-3d-objects) produce a mesh from one image. Unseen sides are invented, scale must be set from measurements, and running it locally is reported to need Linux and an NVIDIA GPU with 32 GB of memory.

## 6. Capture the real room as a Gaussian splat

The most photographic option, and a different kind of model. A splat scene is a large set of soft coloured ellipsoids fitted to many photographs. Each one is a function.

```text
g(x) = opacity * exp(-½ (x - μ)ᵀ Σ⁻¹ (x - μ))
```

Three.js 0.188 has a `GaussianSplat` object and loaders for SPZ, PLY, SPLAT and KSPLAT files. It works with this project's renderer, and its notes say the WebGL fallback is supported. [Postshot](https://radiancefields.com/postshot-comes-to-apple-silicon-macs) and [Gossamer](https://radiancefields.com/platforms/gossamer) are reported to train splats on Apple silicon Macs. Neither was tried.

**Limits**

- The existing recording mostly turns in place, so it holds little depth information. A new capture should move sideways through the room at two or three heights, with steady exposure and plenty of overlap.
- Lighting is fixed as photographed, and objects cannot easily be moved.
- It has no walls to collide with. The current model would remain as invisible collision geometry, aligned using the measured dimensions.
- It may be too large for a single offline HTML file.
- It is a detailed likeness of a private home. Keep captures out of version control under the same rule as the source video.

## Set everything on its support

An object that hovers by a centimetre has a shadow in the wrong place, which reads as fake even when the cause is hard to name. **Status: in use.** The [support test](editing.md#set-objects-down) found shoes, both nightstands, their books, the media stand and several small items 5 to 35 mm away from what should hold them. They were set down on 30 December 2026.

The idea comes from [AnyScene](https://github.com/apekshik/anyscene), which builds Blender scenes from AI-generated props and casts rays down from each prop's lowest points. Two more of its habits apply here: check furniture from about 30 cm above the floor, where gaps show, and vary dust, crevice dirt and roughness as well as colour. The second supports the [surface functions](#3-surfaces-from-math-functions) above. Its generated props are 10 to 60 MB each, too large for this offline file without heavy reduction.

## Suggested order

1. Baked light, tone mapping and dark reflections. **Done 30 December 2026.**
2. The coffee table and ottoman. **Done 30 December 2026.**
3. Bump and roughness functions for the sectional, floor and rug. These need a light with a direction, because a light map alone does not respond to bumps.
4. New photographs of the prints, quilt and cartons.
5. Cushion shapes and draped cloth.

Treat a splat capture as a separate experiment. Choose it if matching the photos matters more than being able to edit the room.

Record the before and after view, the cost and the commit here as each technique lands, and change its status.
