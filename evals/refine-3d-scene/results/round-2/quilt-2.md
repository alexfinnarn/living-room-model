The quilt is finished. It now looks like a thick, padded patchwork quilt folded on the sofa, not a flat board. All 19 tests pass, and `dist/Living-Room.html` is rebuilt, so you can open that to see it.

**What I changed**
- **Quilt shape:** it's now layers of folded cloth with rolled edges, raised padding between the stitches and a slight sag where the cushions meet. As in the photos, the red backing shows at the right end, with its far corner leaning up on the back cushion.
- **Quilt pattern:** I replaced the picture with one straightened from your approved photo `references/2330.webp`, so the patchwork blocks are the real ones.
- **Quilt position:** I moved it slightly to the right to match the photos.
- **Corner blanket:** the old model had a second flat "quilt" square there. The photos show a crumpled argyle blanket in beige, navy and taupe, so I made that instead.
- **Lighting:** I recalculated the room's light at full quality, so the shadows fit the new shapes.

The cloth shapes are in the new `src/cloth.js` and are placed in `src/scene.js`. I also added three tests and updated `README.md` and `docs/README.md`.

**What I checked**
- I looked at all five views and several close-ups.
- I walked around the sofa end of the room in the built file. Furniture still blocks you as it should, and the areas you can't walk through are unchanged.
- Every browser ran headless.

**What I left alone**
- The teal blanket and pillow are still simple, smooth shapes, so they look plainer next to the new quilt.
- `preview.jpg`, the picture in the README, still shows the old quilt. It was already out of date, as it's also missing the ottoman and coffee table.

I haven't committed anything.
