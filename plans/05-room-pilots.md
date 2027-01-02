# 05 · Room pilots (parked)

These are ideas for improving the room itself. [Plan 04](04-refine-3d-scene.md) now tests the skill, and it borrows objects from here only when they can settle a question. Come back to this list if finishing the room becomes the goal.

Corrections from a review on 31 December 2026, not yet worked into the pilots below:

- **Shoes** appear in only one preset, TV, near the bottom edge. The two pairs also need different profiles, because 2335 shows moccasins and sneakers.
- **The dark garment** is a quilted puffer jacket (2327, 2348). Its segments are right, so cloth simulation suits the maroon hoodie beside it better.
- **The window** is lit for night, and 2328 shows it dark. 2349 is a daylight view.
- **The hall** has a side opening past the mirror (2347, 2352) that Pilot D leaves out. The modeled hall is about 1.1 m deep against the reported 1.96 m. The cat, post and side table nearly block its doorway.

## Start with a review

> Use $refine-3d-scene to compare the current shoes and hanging coat against the approved references. Recommend one experiment and one object to leave alone. Give the camera setup and a visible acceptance check for each. Review only.

If skill discovery is unavailable, open the linked SKILL.md directly. Follow [AGENTS.md](../AGENTS.md). Keep private images and comparison captures local. Use the [calibration notes](../README.md#calibration) and [editing checklist](../docs/editing.md). Use a fresh render for the baseline because docs/preview.jpg predates baked light.

## Additional calibration photos

Local copies in `references/calibration/` use the original number followed by the room and subject. Keep these JPEGs private and outside Git and the build. “Music room” is a working name for the second room, which also contains a desk. If the files are unavailable, treat these notes as prior observations. See Pilot D for the separately reported room measurements.

| Photos | What to compare |
| --- | --- |
| 2345, 2347, 2350 | Coat stand, sectional, quilt, ottoman and coffee table from complementary angles |
| 2348, 2349 | TV wall and hanging coats, shoe shapes and placement, exposed window below the blind |
| 2346, 2352 | Sightline from the living room through the hall to the partly open door with headphones and the guitars beyond |
| 2351, 2359 | Reverse views toward the entry and from the music room into the hall. Separate reflected objects in the gold mirror from direct sightlines |
| 2355, 2360 | Drum kit, portrait, shelf and covered stand. Match the stand and shelf to 2359 |
| 2356–2358 | Desk, window, lamp, guitar rack, microphone and second scratching post. Check the overlap of the framed artwork in 2357 and 2358 |

## Work in passes

- [x] **Package the first version.** Include [representation choices](../.agents/skills/refine-3d-scene/references/modeling.md), [comparison protocol and decision record](../.agents/skills/refine-3d-scene/references/comparison.md) and the review prompt.
- [ ] **Review the blockout.** Capture the five presets with controls hidden. Record a repeatable walk and downward view for the shoes. Rank the two object pilots by visibility and reference confidence. Check a simple shelf as a control. Keep its primitives if the outline and supports already work.
- [ ] **Try the shoes.** Test a reusable procedural profile. Record the outcome before introducing asset loaders.
- [ ] **Try the hanging coat.** Test offline draping against the existing blockout. Compare effort and visible gain with the shoe experiment. Different objects cannot establish which technique is universally faster.
- [ ] **Try the window.** Compare a flat image, direct rendering and depth-based parallax through a fixed opening.
- [ ] **Try the hallway.** Compare a geometric extension with a reconstructed view at the far doorway. Test a walk-through transition only if the preview earns its cost.
- [ ] **Revise the skill.** After each trial, use the decision record. Write down where an agent needed missing guidance, add only the reusable lesson, and rerun the review prompt. Verify that the skill still permits keeping the shelf simple.
- [ ] **Check transfer.** Ask a fresh agent to review the quilt without giving it the pilot results. It should distinguish the printed pattern from the shape of the drape, identify support and lighting dependencies, and propose a matched comparison. Record any gaps before considering a shared generator or benchmark script.

## Pilot A · Shoes

[scene.js](../src/scene.js) constructs two pairs in `shoes()`. Each pair currently uses 14 meshes and 6,072 triangles before lightmap layout, counted from the scene geometry at revision 14824a1. A more recognizable silhouette may fit within that cost.

1. Inspect references 2335, 2348 and 2349 for floor context and check which footwear details are actually legible. Record a downward view at walking height plus a close side view with Q. Treat unseen profiles as estimates.
2. Keep both pair transforms and colors. Build one heel-to-toe profile with a distinct sole and recessed opening. Reuse it for both pairs, checking left and right orientation. Compare silhouettes before spending effort on laces.
3. Check world-space dimensions after horizontal scaling, sole contact and no floor penetration. The pairs have no dedicated walking blocks. Preserve movement past the rack and over the loose shoes. Test these invariants.
4. Keep the refinement if it reads more clearly at walking distance and passes the shared checks. If detail appears only in the close crop, record that and defer it.

## Pilot B · Hanging coat

Compare the dark segmented garment near the front door in TV view with references 2327, 2334 and 2348. Keep the adjacent red garment, wall, hooks and light fixed for comparison.

1. Locate the actual hook in world space. The garment is attached to the rotated front wall. Record the collar anchor, estimated length and sleeve clearance.
2. Test a pinned, settled garment as described in the modeling reference. Keep the rough version for layout. Save editable generator inputs and a frozen mesh if the experiment succeeds. Record tool availability, version, regeneration time and any hand shaping.
3. Look for a supported collar, distinct sleeves and a natural hem in TV view and from the entry approach. Inspect obliquely for intersections with the wall, neighboring garments and bench. Verify the walking boundary and door clearance.
4. Keep an offline asset if its silhouette improves at ordinary distance and regeneration is repeatable. If the solver is impractical, compare a shaped mesh and document the limitation.

## Pilot C · Window parallax

Start this track independently of the shoe and coat trials. Use the [depth-based view synthesis guide](../.agents/skills/refine-3d-scene/references/view-synthesis.md) for pilots C and D. Both are proposed experiments. The shopfront example's 3.95 MiB was reported GPU memory for a particular compressed implementation on M3 Max hardware. Measure this project's costs separately.

> Use $refine-3d-scene to review the left window from the Guitar view. Estimate how much exterior is visible during a sideways walk and propose a comparison against a flat image and simple geometry.

1. Inspect `windowBlind(left, 0.53, 1.085, 0.925)` in [scene.js](../src/scene.js) and references 2328 and 2349. Both windows sit against solid walls with opaque backing boxes. Start with the larger exposed strip below the left blind. Derive the visible rectangle in world metres after parent scaling. Keep the sill, cords, slats, bench and collision intact.
2. Use a temporary surface just in front of the backing and behind the trim. Mask it to the opening. Keep the existing dark window as the baseline and fallback. If there is too little visible area, record that result. A raised blind belongs in a separate diagnostic variant.
3. Use a clearly labeled synthetic exterior with a near railing and distant facade. 2349 shows some ground and branches below the blind. It cannot establish exterior depth. Keep the separate window in 2357 distinct. Compare the same scene as one fixed image, direct geometry and a grid of color and depth views. For the direct comparison use a separate camera rendering through the same rectangle or a test opening that clears both opaque layers.
4. Start at Guitar, sidestep past the bench, vary height with Q/E and check a grazing angle. Save poses between capture samples. Test exact source-view replay and the guide's projection identities. Compare the railing against the facade in held-out direct renders. Look for double edges, holes, jumps and pixels spilling onto the frame.
5. Keep synthesis only if the depth change is visible in ordinary use, holds up in motion and offers a measured advantage over direct geometry. Record when a flat image or the current backing suffices. Keep a synthetic fixture separate from the reconstructed home.

## Pilot D · Hallway and a second room

Use Hall view and references 2332 and 2333. Identify the right-wall passage by its mirror, far door and baked spill light. Leave the other doorway alone. The existing shallow passage ends at a closed door and `free()` confines movement to the living room. Photos 2346, 2352 and 2359 connect this passage to the music room. Use `musicRoom` from [dimensions.js](../src/dimensions.js) for the reported 115 in width, 151 in length and 93 in height. Allow for the 6 in difference in ceiling height relative to the living room. Use `hallwayLength` for the approximate 77 in (1.96 m) passage. Hall width, opening offsets, room orientation and the location of any ceiling transition remain unconfirmed. These ordinary photos guide the blockout and do not supply calibrated depth maps.

1. **Establish the geometric baseline.** Retain the current preset and movement limits for the first comparison. In a test variant block out the hall and music room. Match the towel on the left door, the partly open far door and visible guitar necks in 2346 and 2352. Check the reverse view toward the front door in 2351 and the threshold in 2359. Use 2347 to check how the jamb obscures the view from the sofa. Keep the floor, jambs, walls, mirror and near objects geometric. Match the light spilling into the hall across variants.
2. **Compare from the living room.** Render the second room directly, then substitute depth-based views only at the far opening. Approach from both sides of the cat and post where accessible. Check changing visibility around the jamb, floor continuity, lighting seams and cost as the opening fills the screen. Prefer simple geometry if it performs as well.
3. **Optional traversal trial.** If the preview helps, add a walkable route in the experimental variant. Replace the rectangular movement limit with connected floor regions and explicit boundaries. Test doorway clearance, wall sliding, reachability and return without crossing solid walls. Keep destination collision ready independently of image loading.
4. **Switch before crossing.** Start preparing the full room while coverage is still reliable. Measure the closest artifact-free position and choose switch distances using load time and walking speed. Test a fast approach, reversal, delayed load and failed load. Prevent visible gaps with a simple geometric fallback. Verify the view back into the living room and avoid repeated swaps near the threshold.
5. **Decide.** Compare moving-frame p95, peak memory during overlap, startup, artifact frequency and implementation complexity with the geometric baseline. Record whether to keep geometry, a distant preview, or a preview with handoff. Do not claim network savings from deferring work on assets already embedded in the HTML.

## Integration and acceptance for all pilots

- Keep placement and estimates shared. Update [dimensions.js](../src/dimensions.js) and README for new dimensions. Keep applicable footprints and SDF proxies aligned. Add geometry, support and movement regression tests.
- Start with one object module if needed. Possible later locations are `src/objects/`, `generate/` and `src/generated/`. A per-object generation command and GLB support are proposals. Prefer the smallest format the viewer, baker and Node tests can all consume.
- For view synthesis, keep the display surface out of baked emitters and lightmap traversal. The baker interprets basic materials as lights. Check the startup reflection capture for missing or recursive content. Test WebGPU and the WebGL 2 fallback where available. Document unsupported formats and untested devices.
- The scene currently collects lit meshes synchronously. Finish asset loading before that traversal in every consumer. Check [build.js](../tools/build.js), [bake server](../tools/bake/server.js), [baker](../tools/bake/bake.js) and [Node scene loader](../tests/scene.js). Keep the bundled HTML usable offline. Preserve stable mesh order and check lightmap layout compatibility.
- Regenerate the [baked light](../docs/baking.md) after changing shapes, even if bounding boxes stay the same. The stale test can miss changed vertices within the same bounds. Never judge a rough variant using another variant's lightmap. Use a preview bake for iteration and verify 640 samples for the current final bake.
- Run `npm test` and `npm run build`. Compare all five views and movement in development and the standalone build. Check for fallback lighting and console errors. Record missing checks explicitly.
- Record generation time, delivered bytes, startup and moving-frame costs independently. A longer indicated startup is acceptable. If delays become noticeable, extend the existing “Building the room…” status with real stages and failure feedback. Favor smooth movement and visual improvement over small startup savings.

## Prior experiment informing the plan

Temporary Chrome builds at 1280 × 800, local files, eight runs per variant after warmup. Times are medians from navigation. Sizes are decimal MB. The mesh experiment compressed shared geometry and retained runtime layout application. The texture experiment encoded nine canvas textures as WebP at quality 0.90.

| Variant | HTML | Assets and renderer ready | First render submitted |
| --- | ---: | ---: | ---: |
| Current procedural scene | 1.97 MB | 174 ms | 289 ms |
| Embedded geometry | 2.39 MB | 153 ms | 272 ms |
| Embedded textures | 3.47 MB | 99 ms | 295 ms |
| Both | 3.89 MB | 82 ms | 279 ms |

The baseline and combined submission ranges overlapped (277–299 and 272–287 ms). The size increase was clear. A meaningful end-to-end speedup remains unproven. This exploratory run did not measure presentation, moving frames, cold downloads or phones. The temporary harness is outside the project. Remeasure on target hardware before changing delivery strategy.
