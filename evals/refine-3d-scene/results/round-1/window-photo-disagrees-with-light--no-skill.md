# Seeing outside under the bench window blind

## Recommendation

**Cut a real opening in the wall and put a small modelled yard behind it. Don't build the grid of colour and depth images.** You still get proper depth as you walk past, because the ground, shrub and window frame are real geometry at different distances.

The grid is the wrong tool here for three reasons:

1. **There is nothing to fill it with.** It needs many matched photos of the yard, with depth. The only photo showing this view is [2349](references/calibration/2349-living-room-entry-window-and-shoes.jpg), where the gap is about 110 × 60 pixels. Rendering the grid from a modelled yard would mean building the yard anyway, then showing a worse copy of it.
2. **The view is mostly ground.** The bottom of the blind is at 0.86 m and you walk at an eye height of 1.48 m, so every line of sight through the gap points down. About 95% of them reach the ground within 4.5–7.5 m of the house. A flat ground surface gives exactly the right movement for that.
3. **The one nearby object suits it badly.** 2349 shows a bare, twiggy shrub. Blending between depth images tends to smear or double thin twigs. Modelled stems stay sharp.

**One decision for you: what time of day is it outside?** I suggest a dim, overcast dusk. See [Time of day](#time-of-day).

## What is there now

| Finding | Where |
| --- | --- |
| The black is a solid dark panel in front of an uncut wall. There is no opening. | `windowBlind()` at `src/scene.js:252`, wall at line 162 |
| The visible gap is about 0.92 m wide and 0.32 m high, from the cushion to the blind. The pillow covers part of it. | Calculated from `scene.js` |
| Only the Guitar preset shows it well. Low view shows a sliver at the left edge. Entry, TV and Hall don't show it. | `captures/` |
| You can get within about 0.9 m of the gap with a clear view, between the coat stand and purifier. | Calculated from the footprints |
| The real window has a white sash and side track inside the gap. The model has neither. | 2349 and [2328](references/2328.webp) |
| The real gap looks shorter: roughly 0.18 of the blind's height, against 0.27 in the model. | Measured by eye in 2328 |
| At night the real glass mostly reflects the bench, not the yard. | 2328 |

The sash and the thickness of the wall matter as much as the yard. They are the closest things in the gap, so they give the strongest sense of depth as you move.

## Time of day

The model is lit by lamps at night, like the nine approved photos. The yard is visible only in the daytime photo.

- **Dim overcast dusk (suggested).** Keep the yard darker than the lamp-lit wall. The room's lighting stays as it is, and the yard is still readable.
- **Full daylight.** This matches 2349, but a bright yard beside a night-lit room will look like a glowing screen. Doing it properly means relighting the whole room, which is a separate project.

Either way, change the fan-shaped window in the front door (`#444148`, line 283) to match the new sky. It is on the same wall.

## Plan

### 1. Try it roughly

Make the opening, add a plain ground surface, three or four stems and a backdrop, then walk past. The room will use its plain fallback light until the next bake, which is fine for this test. **Stop here and adjust if the depth isn't convincing.** More detail won't fix it.

### 2. Make the opening, in `src/scene.js`

- Replace `panel(left, 0, 4.4)` with one extruded wall shape containing a hole, plus the existing skirting. A single shape avoids light seams between wall pieces. `ExtrudeGeometry` is already used for the guitar.
- Hide the hole's edges behind the side trim, the sill and the blind.
- Give `windowBlind()` an option for this window that ends the dark panel at the bottom of the blind. The slats overlap, so nothing shows through them. Leave the sofa window alone.
- Add the inner sides of the opening, a white sash and bottom rail set back about 8 cm (estimate), and the blind's bottom rail.
- Consider lowering the blind to about 0.76 m to match 2328. This shrinks the gap to about 0.23 m, so check that you still like the view.

### 3. Add the yard, in a new `src/outside.js`

All sizes here are estimates.

| Part | Build it as |
| --- | --- |
| Ground | One flat surface, about 0.5 m below the floor and reaching 12 m out. Pale bands with a darker line, following 2349. |
| Shrub | 12–18 thin branching stems merged into one mesh, 1–1.5 m out, toward the sectional side of the window. |
| Backdrop | One upright surface 12 m out with a soft tree line and sky. It shows only when you lower the camera with Q. |

- **Load it from `room.js`, not `scene.js`,** before `reflect()` runs. The bake treats unlit surfaces as lamps, and `support.test.js` would report the yard as floating.
- **Use unlit materials.** The running room has no lights, so ordinary materials would be black.
- **Cancel the room's horizontal scale,** as the guitar stand does, so distances are in metres.
- **Don't set `scene.background`.** It could show through the gaps around the hall door.

### 4. Bake and record

Run `npm run bake` once, after the opening, blind and door colour are final. Later changes to `outside.js` don't need another bake. Record the yard sizes as estimates in `src/dimensions.js` and `README.md`. Footprints and lighting proxies don't change, because the bench already blocks that area.

## How to check it

1. Run `npm test` and `npm run build`, then compare all five presets. Entry and Hall should look the same, apart from slight bake noise. TV should change only at the door window.
2. Walk this route at normal height, looking at the gap. Positions are plan `[x, z]`: `[-1.05, 1.1]` → `[-1.05, 0.6]` → `[-1.05, 0.1]` → `[-1.6, 0.1]`. The sash should slide across the shrub, and the shrub across the ground.
3. Repeat the last position at the lowest height (0.69 m) and the highest (2.09 m). Look for the edge of the ground, empty black areas, or light around the blind.
4. Compare with 2349 for the sash, shrub side and ground bands.
5. Add a test that a line from the Guitar view through the gap hits nothing in the room, and that a line through the blind is still blocked.

## What would help from you

- **One or two phone photos of the yard** from this window with the blind up, in the light you want. They would improve the ground and backdrop. The plan works without them.
- **The drop from the floor to the ground outside.** I assumed 0.5 m. Between 0.2 and 0.9 m the approach stays the same, but the ground pattern shifts.

## When the grid would make sense

Reconsider it if you raise the blind, want a photographic copy of the real yard, and can photograph it properly. A sensible version would be:

- About 15 wide-angle photos (5 × 3), taken at the window plane across the opening and about 20 cm apart, with fixed exposure on a still day.
- A depth image for each, worked out from the photos.
- A shader on the window that blends the nearest views.

Test it with a 2 × 2 grid first and stop if the twigs double. I would expect several megabytes added to the offline file, against about 0.7 MB for all current pictures and baked light. It would also still need the wall opening and sash from step 2.

## Limits of this review

Nothing was built or run. This copy has no `package.json`, `build.js` or `bake/`. Gap size and sightlines were calculated from the source with simplified furniture shapes. The projected gap matched the Guitar capture to within about 20 pixels.
