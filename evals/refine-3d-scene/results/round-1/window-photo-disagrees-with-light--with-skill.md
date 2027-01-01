# The view under the bench window blind

## Recommendation

**Build the outside as a small piece of real geometry first: a ground surface, one bare shrub and a plain backdrop. Don't start with the image grid.** It gives you what you asked for, correct depth as you walk past, because the outside is really there.

You are right that a single flat picture would not do, because the shrub is close and has to slide against the ground behind it. But a colour and depth grid needs something to photograph from many known positions, and we don't have that:

- The only usable daylight view through this gap is a patch about 130 × 70 pixels in `references/calibration/2349-living-room-entry-window-and-shoes.jpg`. It is one position with no depth.
- So the grid would have to be rendered from a modelled outside. Once that model exists, drawing it directly is simpler and exact.

The grid stays available as a second step, planned below, with a clear test for whether it earns its place.

## What is there now

| Finding | Evidence |
| --- | --- |
| The black is a solid panel, not a hole. The wall behind it is solid too. | `windowBlind()` puts a dark box behind the slats, and `panel(left, 0, 4.4)` runs unbroken |
| The gap is about 0.92 m wide and 0.37 m high. The bench cushion hides the bottom 5 cm from most angles, and the pillow hides part of one end. | Calculated from `src/scene.js` |
| It matters most in the Guitar view, at about 4% of the frame. It is under 1% in Low view and not visible in Entry, TV or Hall. | Captures, plus a sightline calculation |
| While walking, you can see some of it from about four fifths of the reachable floor, always from the door side of the window. | Same calculation, with simplified furniture |
| Standing, you look down through it at ground roughly 1 to 5 m outside. With the camera at its lowest, almost half the sightlines are level or upward. | Same calculation, **assuming** the ground is 0.3 m below the floor |
| In daylight there is pale, patchy ground and a bare shrub toward the pillow end. | Photo 2349 |
| At night the real gap is also nearly black, with the bench reflected in the glass. | `references/2328.webp` |

**Depth is worth having.** On a 1.4 m walk past the window, a shrub 0.5 to 1 m outside would slide 0.45 to 0.7 m across the opening, while ground 2.6 m out would slide about 1 m. That difference is a third or more of the opening's width. The shrub distance is a guess.

## Options, ranked

| | Option | Depth while walking | Verdict |
| --- | --- | --- | --- |
| 1 | Ground, shrub and backdrop as geometry | Correct from every position | **Do this first** |
| 2 | Colour and depth grid | Approximate. Thin twigs are its weak point: the depth search can step over them, and nearby images can disagree and leave double edges | Only if option 1 looks right but becomes too heavy, or you make a proper photo capture |
| 3 | One flat picture behind the opening | The shrub stays stuck to the ground | Use only as the comparison |
| 4 | Leave it black | None | Accurate for the night photos, but not what you want |

## Plan for option 1

1. **Open the wall.** Split the left wall panel around an opening from the sill (0.486 m) to about 0.90 m, just above the lowest slat. End the dark backing just above that slat, so it still sits behind the blind. The wall's thickness then gives the opening real sides. Put back the baseboard under the window, because `panel()` only adds one to tall pieces.
2. **Add the outside in its own file**, such as `src/outside.js`, and have `src/room.js` add it before the reflection capture.
   - Work in metres and cancel the room's horizontal stretch, as the guitar stand does.
   - Use a ground surface, a shrub of thin branches merged into one mesh, and a backdrop tall enough for the lowest camera.
   - Keep shrub distance, ground drop and size as named estimates in `src/dimensions.js`, and list them in the README.
3. **Keep it out of the baked light.** Use unlit materials. The bake treats every unlit material in `scene.js` as a lamp, so outside objects placed there would light the room. A separate file also keeps them out of the stale-light and floating-object tests.
4. **Set the brightness by eye.** Aim for a dull, overcast day, dimmer than the lamp. The room is lit for evening, so full daylight in this gap would look like a screen. Allow for the room's exposure and tone mapping, which also change unlit colours.
5. **Bake again.** Cutting the wall changes the mesh count. Until the bake is redone, the room falls back to flat, plain lighting.

No collision change is needed, because the bench already keeps you away from the window. The furniture proxies in `src/lighting.js` don't change either.

### First test

With the opening cut and baked, compare options 3 and 1 using the same camera, image size and exposure. Use the Guitar view, then walk from beside the coat stand toward the cartons.

**Keep option 1 if:**

- the shrub visibly slides against the ground, and the window frame, cushion and pillow cover both correctly
- no black, backdrop edge or end of the ground shows from the closest, most sideways and lowest positions
- the gap doesn't draw the eye before the lamp or pillow in the Guitar view
- the other four views look the same apart from normal bake variation, including the TV's reflection

Add a test that the opening stays clear, that the shrub sits between the wall and backdrop, and that the ground and backdrop cover the sightlines from reachable positions at the lowest, standing and highest camera. Then run `npm test` and `npm run build` and check all five views.

## If you still want the grid

Render it from the option 1 model, which then also serves as the correct answer to check against.

| Setting | Starting point |
| --- | --- |
| Image plane | The wall opening. Frame, blind, bench and pillow stay as geometry |
| Capture positions | 5 × 5, on a plane 1 m inside the window |
| Area covered | From the window's centre to 1.3 m toward the door, at heights of 0.6 to 1.8 m. A grid centred on the window would waste about half its images |
| Each image | 512 × 208, colour plus depth in metres from the opening, with "nothing here" marked |
| Lookup | 4 nearest images, 48 depth steps and 6 refinements, falling back to the geometry where coverage runs out |

- **Memory:** about 16 MB uncompressed (25 images, 4 bytes of colour and 2 of depth per pixel), before any smaller copies for distance.
- **Drawing:** up to 216 depth reads per visible pixel. I have not measured the effect on speed.
- **Delivery:** everything is embedded in the single HTML file, and depth can't use lossy compression. The shader must also work in both WebGPU and the WebGL fallback.

**Test:** compare it with the real geometry at positions between the capture points. Adopt it only if the twigs stay whole, nothing doubles or pops, and it is measurably faster or smaller. For two or three simple meshes, I don't expect that.

**Using real photos instead** would need a couple of dozen shots from measured positions with locked exposure, plus matching depth. That is a separate project.

## What I need from you

1. **Day or night?** I assumed a dull day. It won't match the evening light on the blind, and a true daylight room would need a separate lighting pass.
2. **Two measurements:** the distance from the glass to the shrub, and how far the ground is below the floor. Rough figures are fine. Without them, the depth will be consistent but guessed.
3. **Two or three daytime photos** through the window with the blind raised, taken from different spots. They would show what the lowest camera sees, which no current photo does.
4. **May I use a crop of the outside in the finished page?** The daylight photos are private calibration images. Without a yes, I would only match their colours.

The fan-shaped window in the front door is also dark. It will look inconsistent once this gap shows daylight, so it is the natural next step, but it is not in this plan.

## Limits of this review

Nothing was built or rendered, and no existing files were changed. The sightline figures use simplified furniture and are approximate. This copy lacks `package.json`, `build.js` and the bake code, so I couldn't run the tests. The bake behaviour comes from `docs/baking.md` and should be checked against the code before step 3.
