# Media stand: is it good enough?

**Refine it, once, and mainly its structure.** The model shows a different piece of furniture from the one in the photos: three narrow bays instead of two wide ones, and it is probably about 7 cm too low. Fix those two things and reuse the wood finish already on the coffee table. The width, position and footprint can stay as they are.

If you only want the room to read as "TV on a black shelf unit", it already does that. The case for the work is likeness. The stand shows in just one of the five presets (TV), but it is in the middle of that view, and [docs/editing.md](docs/editing.md) lists shelving as something to inspect there.

## What differs

Best photos: [2348](references/calibration/2348-living-room-tv-wall-and-coat-hooks.jpg) for the whole front, [2334](references/2334.webp) and [2327](references/2327.webp) for detail. Compare with [captures/tv.png](captures/tv.png).

| | Real stand | Model | Matters? |
| --- | --- | --- | --- |
| Bays | Two, with one centre post | Three, with two inner uprights | **Most.** Visible at a glance |
| Height | About 0.58 m (estimate) | 0.514 m | **Yes.** Also leaves too much wall showing under the TV |
| Frame | Corner legs about 5 cm wide, a rail under the top, a deeper rail at the bottom, slight overhang | Equal thin slabs and panels, with shelf edges showing as lines across the side | **Yes.** This makes it look like generic shelving |
| Middle shelf | Above centre, so the lower opening is taller | Near centre, openings almost equal | Yes, fix with the frame |
| Finish | Black with visible wood grain | Flat black | Yes, and cheap |
| TV foot | Sloping grey plate with a bright edge, no neck visible | Dark block and a visible neck | Some |
| Contents | Console with two controllers in the left bay; grey case and books in the right | Console in the middle; the same four-book stack three times | Some. The repeats stand out |
| Width | About 1.47 m (estimate) | 1.44 m | No. Within the error |

**Height is the least obvious finding, so check it first.** I estimated it from photo 2348, using the 55 in TV as the scale. The result stayed at 0.58–0.59 m across a range of assumed lens settings, but it comes from one photo and points picked by hand, so allow a few centimetres. A tape measure from floor to stand top would settle it.

The same estimate puts the TV about 5 cm above the stand, against 14 cm in the model, and the bottom of the TV within about 2 cm of where the model has it. So raise the stand and leave the TV where it is.

## What to change

All of this is in the "Open media stand" section of `src/scene.js`.

1. **Rebuild the frame.** Two bays, corner legs, one centre post, top and bottom rails, and a top that overhangs by 1–2 cm. Keep the outer width and depth. Starting heights above the floor, all estimates:
   - top surface 0.58 m
   - underside of the top rail 0.53 m
   - middle shelf surface 0.39 m
   - bottom rail from 0.04 to 0.13 m
2. **Reuse the coffee table's `ebony` material**, which is currently local to that block. Check that the grain runs along each part.
3. **Move what sits on it.** Raise the papers, remotes and TV foot with the new top. Shorten the neck. Shorten the carton from below, so the antenna above it stays put.
4. **Swap the contents.** Console and controllers at the right of the left bay, then one flat pair of books, a few upright books and a grey case in the right bay. Replace the TV foot with a sloping plate.

If you want less, do 1 to 3 and only move the console and books to fit the new bays.

**Stop there.** Skip the cables, plastic bag, glasses and power strip, and the bags and clothes on the floor, which appear in some photos and not others. Keep mail and cards as blank paper: the real ones are personal.

## What else it touches

- **Dimensions:** add the stand to `src/dimensions.js` and the README as an estimate, or as measured if you take the tape to it.
- **Collision:** no change if the width and depth stay the same.
- **Lighting proxy:** raise the stand's box in `src/lighting.js` to the new height.
- **Tests:** add one for the stand's height and for the gap below the TV.
- **Baked light:** needs a new bake, about 85 seconds in a WebGPU browser. If other changes are planned, bake once for all of them.

It is done when the TV preset shows two bays, a taller lower opening, visible grain and only a narrow gap under the TV, with nothing floating or sunk into the top.

## What I could not confirm

- **Depth.** No photo gives a reliable figure, so I would leave it.
- **The sides, back panel and foot of the centre post.** They are dark or hidden. Keep them simple.
- **An exact match of view.** No photo was taken from the TV preset's position, so I compared structure and proportions, not pixels.

I reviewed the code, photos and supplied captures. I did not run the room, the tests or a bake: this copy has no `package.json` or build files. No existing files were changed.
