The scratching post is finished, and it now closely matches the one in your photos. To see it, open `dist/Living-Room.html` and press 5 for the Hall view. Walk up to the post, because the on-screen buttons cover its lower half in that view.

**What was wrong:** the old post was a box with dark horizontal stripes, a plain cap and a small base. The real one has vertical ribs, a two-layer cap and collar, and a wide, thin base.

**What I changed**
- **Column:** it now has pale vertical sisal ribs with a seam down two sides. There is a fuzzy, slightly swollen patch where it's been clawed, plus claw marks and a few loose fibres.
- **Cap, collar and base:** these are now brown fibreboard. The cap and collar show their two layers, and the cap has its screw holes and scuff.
- **Size:** it is 84 cm tall on a 41 cm square base. I worked this out from one photo, so expect it to be about 2 cm out either way.
- **Position:** I moved it about 6 cm, which matches its distance from the front wall in the photo and keeps the wider base clear of the cat's paw.
- **Lighting:** I recalculated the room's lighting so the shadows fit the new shape.

I also updated the tests and the docs. All 17 tests pass, all five views look right, and you still stop at the post when you walk into it. The finished file opens without errors, and every browser I ran was headless.

**What still differs from the photos**
- The real post stands about 18 cm closer to the hall wall. I left that alone because the front door and floor vent in the model are also placed differently from the photos.
- I didn't add the loose board leaning behind the post.
- `preview.jpg` still shows the old post.

I haven't committed anything. The post's size and position are in `scratchingPost` in `src/dimensions.js`. If you change them, run `npm run bake` and then `npm run build` to update the lighting and the finished file.
