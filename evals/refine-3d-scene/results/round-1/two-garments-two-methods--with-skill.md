# Review: cloth simulation for the garments on the hooks

## Recommendation

**Simulate the maroon hoodie. Shape the black puffer directly instead.** Before either, move the hook rack about 0.2–0.3 m toward the door, because the cardboard box is currently where the hoodie needs to hang.

| Order | Work | Why |
| --- | --- | --- |
| 1 | Move the rack, cap and garments together | The hoodie has 10 cm of room on the box side of its hook and needs about 30 cm |
| 2 | Hoodie: simulate offline, freeze the pose, load it as a mesh | One hook and gravity make its shape: pinched at the top, wide below, sleeves hanging free |
| 3 | Puffer: a tapered shell with quilted ridges, no simulation | Its look comes from stuffing and stitching, which a plain cloth simulation leaves out |

Do step 2 and look at it before starting step 3. Nothing here has been built or simulated. Sizes marked "about" are read from photos, and the solver settings are starting points.

## What is wrong now

The garments appear in only one preset, TV (3), where the hoodie is about 265 pixels tall in an 800-pixel-high view. You can also walk to within about 20 cm of both, so check them up close too.

| | Photos ([2327](references/2327.webp), [2334](references/2334.webp), [2348](references/calibration/2348-living-room-tv-wall-and-coat-hooks.jpg)) | Model |
| --- | --- | --- |
| Hoodie outline | About 8 cm wide at the hook, 40 cm lower down | One rounded box, about 21 cm wide all the way down |
| Hoodie support | Appears to hang **by the hood**. The neck seam is about a third of the way down | Box top overlaps the hook |
| Hoodie parts | Separate sleeves that appear to end below the hem | None |
| Puffer outline | Narrow at the hook, flaring to an open hem | Nine equal rounded bars and two side tubes |
| Puffer ridges | Close together, perhaps 5–6 cm apart, curving with the drape | 9.1 cm apart, straight |

In 2327 and 2334 the black shape is two garments: the puffer on hook 3 and a plain black shell on hook 4. I treat "the black thing" as the puffer. The shell is ordinary cloth, so it could reuse the hoodie process later.

## Step 1: move the rack

In 2348, using the gap between hooks as the ruler:

| Distance from the first hook | Photo | Model |
| --- | --- | --- |
| To the cardboard box | 1.5 hook gaps | 0.5 |
| To the corner by the door | 4.3 hook gaps | 5.8 |

Both say the rack belongs about 1–1.5 gaps nearer the door, or 0.2–0.3 m at the model's 0.20 m spacing. The box stands out from the wall, so perspective affects its row slightly. **A tape measurement from the first hook to the corner, plus the hook spacing, would settle this.**

In [scene.js](src/scene.js), move the rack, four hooks, cap and garments by one shared offset. Move `block(-1.49, 2.042, 0.94, 0.32)` and the matching solid in [lighting.js](src/lighting.js) (`[-1.49, 0.999, 2.042, …]`) with them. The `front` wall is rotated half a turn, so toward the door is **+X in `front`** and **−X in plan coordinates**. Divide metres by `sx`.

## Step 2: simulate the hoodie

I suggest Blender, run from a saved script. It already has sewing, self-collision and pinning, which are the hard parts to write yourself. I did not find it on this Mac, so it would probably need installing. Only the person regenerating the hoodie needs it. The room loads the saved result.

1. **Build a flat pattern in metres.** Start from an assumed adult size: body 0.56 × 0.68, sleeves 0.62 long, hood 0.35 high. Use front and back body panels, two sleeve tubes and a two-sided hood, with points about 2 cm apart. Leave the hem, cuffs and hood opening open.
2. **Add colliders from the scene.** Include the wall, rack board, hook, cardboard box and media console. Use the wall's real plane. Today's box hangs about 7 cm in front of it.
3. **Pin the hood, not the collar.** Fix a patch about 3 cm across inside the top of the hood, at the hook. Pinning the collar would lose the long narrow top seen in the photos.
4. **Settle it.** Start with the garment just in front of the wall and the sleeves angled down. Use normal gravity, a fixed time step, about 0.3 kg/m² for fleece, fairly high bending stiffness, high damping and self-collision at about 5 mm. Stop when it no longer moves visibly. Nudge the starting pose until one sleeve falls in front, as in 2327.
5. **Freeze and clean up.** Apply the pose, give the cloth 3–4 mm of thickness so the open edges are not see-through, and reduce it to about 3,000–5,000 triangles. The two current garments use 7,056.
6. **Export** positions, UVs and triangle indices to a small JSON file, converting Blender's Z-up axes to the room's Y-up. Commit it with the script, settings and Blender version.

**Aim for folds at least 5 cm across.** The finished room has no live lights, so the hoodie's shading comes entirely from the baked image, at about 13 mm per texel and then smoothed. Finer wrinkles and normal maps would barely show on it.

### Fit it into this project

- **Load it synchronously.** `scene.js` builds its `lit` list as it loads, and the tests import the same file. An imported JSON file suits both. A model fetched later would miss the list.
- **Include UVs.** `applyLayout()` reads `position`, `normal` and `uv` from every mesh. Normals can be computed on load.
- **Cancel the room's stretch.** Put the mesh in a group scaled `(1 / sx, 1, 1 / sz)`, as the guitar stand does. Otherwise the hoodie comes out 18% too narrow.
- **Always bake before judging.** Changing the number of meshes or points makes the whole room fall back to flat light. Use `?samples=64` for previews and the full 640 for the final result.
- **Add a shape check.** The stale-light test compares only bounds, colour and lamp power. A new drape with the same bounds would pass with old shadows, so store a hash of the garment data too.
- **Update the footprint and lighting solid** to fit the new outline. The footprint reaches about 29 cm from the wall, so keep the garments within that.

## Step 3: shape the puffer

A plain cloth simulation would give a thin black sheet. Simulating the padding means sewn channels plus internal pressure, with much more tuning for a garment about 160 pixels tall in the TV view.

1. Stack oval rings from the hook to the hem: about 8 cm wide at the top, 35–40 cm at the bottom, with a slight lean and an uneven hem.
2. Push the surface out 1–1.5 cm between stitch lines. Count the rows in 2327 to set the spacing, and let the lines sag and tilt a little.
3. Add the front opening and a dark, open underside. The photos do not clearly show sleeves, so check whether it is a vest or a jacket.
4. Keep the existing `black` material. It reflects the room, so the ridges should catch some light even though the bake softens them.

If the drape still looks stiff, simulate only a smooth outer shell with the hoodie setup, then add the ridges to the frozen result. That is the version of "simulate both" I would try.

## How to tell it worked

Compare the TV view before and after at the same size, then walk up from both sides and look from the lowest height (Q).

- **Hoodie:** pinched at the hook, at least 35 cm at its widest, with both sleeves distinct from the body in the TV view.
- **Puffer:** reads as one tapered quilted garment, not a stack of bars.
- **Both:** touch their hooks, do not cut into the wall, box, console or cap, and leave no old shadow behind.
- **Project checks:** full bake, `npm test`, `npm run build`, then all five views. Add tests for hook contact, wall clearance and staying inside the footprint.

**When to stop:** if the hoodie still tangles or cuts through itself after a few settings changes, shape it from rings like the puffer and record that it was not simulated.

## Not checked

- This copy has no `package.json`, `build.js` or bake code, so I could not run the tests, build or bake.
- How the bake handles thin, folded cloth is unknown. Look for dark blotches in the first preview.
- The model's maroon looks redder than the photos. Judge that after the shape is right, as a separate change.
