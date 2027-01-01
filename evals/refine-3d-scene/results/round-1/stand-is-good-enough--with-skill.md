# Media stand review

## Recommendation

**Worth one small correction. Not worth detailed modelling.**

The stand has the right width, colour and position, and reads as a low black open shelf. Its layout is wrong, though: the real one has **two wide bays** and the model has **three narrow ones**. That is visible at normal size in the TV view. A few resized boxes fix it. Wood grain, bevels and accurate clutter can wait.

If nobody will look closely at the TV wall, leaving it alone is reasonable. The stand appears in only one of the five presets (TV). Entry, Guitar, Low view and Hall don't show it.

## What to change, in order

| # | Gap | Real | Model | Seen in TV view | Confidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Bays | 2 openings, about 0.63 m each, one central post | 3 openings, about 0.43–0.45 m each | Obvious. The two dividers are the main pattern on the front | High. 2348 shows the whole front, 2334 the post and right bay |
| 2 | Space between TV and stand | About 0.05 m | 0.14 m | Clear. A strip of wall shows under the screen, with a block and neck holding it up. The real TV sits low on a wide, sloping silver base | High that it is too big, medium on the size |
| 3 | Stand height | About 0.58 m | 0.51 m | Slight alone. The front edge would move 14–20 px | Medium |
| 4 | Frame | Thicker corner legs, a deep rail under the top, about 0.05 m open below | Thin panels, with shelf ends showing as seams on the side | Minor. Include it only if the boxes are being edited anyway | Medium |

**Leave alone**

- **Width.** About 1.47 m estimated, against 1.44 m in the model. That is too close to justify a change.
- **Depth and footprint.** The photos don't settle the depth, and nothing looks wrong.
- **Wood grain.** It shows in close photos (2327, 2334) but barely in the full view (2348).
- **Clutter.** Bags, papers and books differ between photos. Keep the white console and a few simple books.

## Next step to test

**Change only the bays first.** Keep the current outside size, height and materials.

1. In `src/scene.js` (from line 637), replace the two inner dividers with one central post.
2. Move the white console and its controllers into the left bay, against the post. They now sit where the post would go. So does the lower middle book stack, so move that into the right bay.
3. Bake, then compare the TV view at 1280 × 800 with `captures/tv.png`. Also look from standing height near the hall end of the stand, and from the lowest camera height.

**It worked if** the front reads as two equal bays at full frame, without zooming, and nothing touches the post or floats. If the difference only shows in a crop, stop there.

**Then fix the height and TV together** (gaps 2 and 3). Success means the wall strip under the screen shrinks from about 31–41 px to 10–13 px in the same view. Measure these two things first:

- floor to the top of the stand
- top of the stand to the bottom of the TV

## What the work involves

- **Method.** Plain boxes built in the scene, as now. No imported model, new texture or sculpting is needed.
- **A full bake is required.** Adding or removing a mesh makes the saved light stop fitting, so the *whole room* falls back to plain light until it is baked again. The project docs put a bake at about 85 seconds, or 17 for a preview.
- **The bay change is self-contained.** The walking footprint (`block`, line 681) and the lighting proxy (`src/lighting.js`, line 27) stay as they are.
- **The height change spreads.** Move the papers, remotes, TV, screen glass and TV base, and update the stand and TV proxies. The tall carton stands on the stand too. Shorten it instead of raising it, because raising it would push the antenna to within about 4 mm of the ceiling.
- **Tests.** None cover the stand's layout. Add one for two equal bays, then one for the TV gap when that changes.

## Also noticed

The **carton beside the TV is too tall**. In 2348 its top is below the top of the TV. In the model it rises above it, which also pushes the antenna up. This is outside the stand, but it may be as noticeable as gap 2 and could share the second bake.

## How sure this is

- **Checked:** all five captures, all nine reference stills, the calibration photos and the scene source. The stand appears in 2327, 2333, 2334, 2348 and 2349, and partly in 2346 and 2351.
- **How the sizes were estimated:** I solved the camera position in 2348 from the known 55-inch screen, then measured the front of the stand. The fit was within about 0.4 px, and the results barely changed across a range of assumed lens settings. This assumes a 16:9 panel, a 6 mm bezel and a TV parallel to the stand. Treat the heights as good to a few centimetres, **not as measurements**.
- **Partly hidden:** bags cover the lower left bay in 2348. I assumed its shelf matches the right side.
- **Not done:** no scene files were changed, and no candidate was built. This copy has no `package.json`, build script or bake tool, so I couldn't run the tests, a build or a walk-through.
