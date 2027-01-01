# What to work on this afternoon

**Work on the patchwork quilt on the long sofa, and leave the shoes for another day.** The shoes already read as shoes at normal size. The quilt looks like a thin mattress, and it sits near the middle of the view the room opens on.

This is a review only. I compared the five captures with the photos and read the scene code. I haven't built, baked or tested anything.

## Why the quilt beats the shoes

"Share of view" is the area of the object's outline as a percentage of a 1280 × 800 frame. I calculated it from the scene's dimensions and cameras. It ignores anything in front of the object, so treat it as a rough guide.

| Rank | Candidate | Where you see it | What looks wrong | Photo evidence |
| --- | --- | --- | --- | --- |
| **1** | **Patchwork quilt** | Entry 1.0%, Low 3.1%, and partly in Guitar 2.3% | Flat slab with a thick cream side and ruler-straight edges | Strong: 2330, 2347, 2350 |
| 2 | Hoodie and puffer jacket on the wall hooks | TV only, about 1.6% and 1.5% | The hoodie is a red capsule and the jacket is a stack of tubes | Strong: 2327, 2334 |
| 3 | Aqua throw | Entry 2.3%, and a corner in Hall | Boxy, with a stiff front panel that none of the photos show | Strong: 2330, 2346, 2347 |
| 4 | Shoes | TV only, 0.9% black and 0.7% brown | The brown pair is the wrong kind of shoe | Good: 2335 |

- **The shoes** sit at the bottom edge of the TV view, and about a third of the brown pair is cut off. You would mostly notice the improvement by walking over and looking down.
- **The hoodie** is the least recognisable object here, so this was the closest call. It ranks second because it appears in one preset, needs a whole new shape, and is dark enough that folds would barely show. If the TV view matters most to you, do the hooks first.
- **The quilt** already has a convincing print. Only its shape is wrong, which makes it a realistic job for an afternoon.

## What to change

In `src/scene.js` the quilt is two pieces: a cream rounded box 75 mm thick, and a flat picture laid on top. Replace both with one bent cloth mesh.

1. **Save a baseline.** Keep the current Entry and Low captures, and keep the old version easy to switch back to.
2. **Make a grid that follows the seat.** About 48 × 36 divisions is a reasonable start. The seat top is at 0.549 m.
3. **Shape the outline first.** Dip the cloth 2–3 cm where the two seat cushions meet, at about x = -0.06 in the back wall's coordinates. Make the edges slightly wavy and round the corners. Pull the front edge back from the cushion's edge, as in 2347. About 10 cm is my estimate.
4. **Thin the edge.** Aim for 3–5 cm, with the print carrying over the side so no cream shows. A second folded layer peeking out, as in 2347, is optional.
5. **Add a few broad, low folds.** Use fixed values, not random ones, so before and after captures match.

Reuse `quilt.jpg`. It already includes stitching and small creases. Trim the dark strip on its right side, and correct its proportions, because the current surface squeezes it by about 16%.

Skip these:

- **A cloth simulation.** The quilt lies on an almost flat seat, so hand-placed folds are enough.
- **A normal map.** The room's light is baked without direction, so it would have almost no effect here.
- **Modelled stitches.** The baked light can't show detail finer than about 13 mm.

## How to tell it worked

- In Low and Entry, no cream side is visible.
- In Low, the front edge visibly dips at the cushion gap. A 2 cm dip should be about 10 pixels there.
- The quilt touches the seat along its whole edge, with no cushion poking through. Check this from the lowest camera height and from both ends of the sofa.
- At normal size it reads as a folded quilt. If you can only see the gain in a zoomed crop, stop and move on to the hooks.

## Watch out for the baked light

- **The room will look wrong until you bake.** Merging two pieces into one changes the mesh count, so the room falls back to plain lighting. Use that to judge the outline only.
- **Bake again after your last shape change, even if the tests pass.** The stale-light test compares each object's outer bounds and colour. It can miss folds that move inside the same bounds.
- Use `?samples=64` for quick previews, then a full bake at the end. The docs put these at about 17 and 85 seconds.
- Then run `npm test` and `npm run build`, and check all five views. Add a test that the quilt stays on the seat and behind its front edge.
- The walking boundary shouldn't need to change if the quilt stays within the sofa.

This copy has no `package.json`, `build.js` or bake files, so do the work in the full project.

## If you have time left

Remove the aqua throw's hanging front panel and give the throw the same treatment. In the photos it lies on the seat and stops near the front edge. Do this after the quilt is approved so you can judge each change separately.

## If you still want to do the shoes

Change only the brown pair. Photo 2335 shows open moccasin slippers with a pale lining and a leather tie, while the model has closed laced shoes. A wide, pale opening would do more than better laces. Judge it from the TV view and from standing beside them.

## What I'm unsure about

- The quilt's size, thickness and setback are estimates from photos, not measurements. Measuring the folded quilt would settle them.
- The photos were taken at different times and the bedding moves between them. I'd match 2330, which is one of the nine approved stills.
