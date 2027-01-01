The clothes on the hooks now hang like the real ones. The change is finished and built, so open `dist/Living-Room.html` to see it (press 3, then walk toward the front door).

**What changed on the hooks**
- **Maroon hoodie:** it hangs by its hood, with the hood edge folded over to a point. The sleeves hang loose in front of the body, with ribbed cuffs and hem, seams and a drawstring. I also made the colour less red, to match your photos.
- **Black down jacket:** it's narrow at the hook and flares out, with puffy stitched channels, open cuffs, a slight sheen and a small zip pull.
- **Black shell:** your photos show a second, plain black jacket on the last hook, so I added it as its own piece with a collar.

**Other things I had to change**
- **Rail and red cap:** the rail was floating 2.5 cm off the wall and the cap about 3 cm off its hook, hidden by the old blocks. Both are now attached.
- **Room lighting:** I recalculated it at full quality and added a step that smooths light across cloth, because the folds showed patchy joins without it.
- **Walking boundary:** I widened it slightly to fit the new shapes, and updated the docs to match.

All 21 tests pass, including five new ones for the clothes. I checked all five views in headless Chrome, and the finished file opened without errors. My walking check toward the hooks stopped at the TV stand, so I haven't walked right up to the clothes.

**Still different from the photos**
- The hoodie hangs straighter than in your daytime photo, because the cardboard box sits closer to the hooks in the model.
- The red cap is still a simple shape with blocky shading. I can redo it the same way if you like.
- The README's preview picture still shows the old clothes.

The file grew from about 2.0 to 2.3 MB. I haven't committed anything. The new shapes are in `src/drape.js` and `src/scene.js`.
