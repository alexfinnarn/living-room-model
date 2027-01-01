# What to work on this afternoon

**Work on the two stacked cartons beside the sofa, not the shoes.** Give them the printed faces of the real boxes: the white Easy Home humidifier box on top and the infrared quartz heater box below.

## Why the cartons

| | Cartons | Shoes |
| --- | --- | --- |
| Views they appear in | Entry, Guitar, Low | TV only |
| Share of the picture | About 6%, 7% and 7% | Under 2%, at the bottom edge |
| How they read now | Unclear: vents and a grey panel suggest an appliance | Clearly shoes |
| What the fix needs | Flat artwork on boxes that are already there | New curved shapes |

The shares are my estimates, from projecting simple boxes through each preset camera.

- **They are prominent and wrong.** In `entry.png` and `guitar.png` they stand in the foreground. In `low.png` the side facing you is completely blank. The lower one is plain brown, while the real one is white, black and orange.
- **The references are good.** `2329.webp` shows the front and side of both boxes. `2328.webp` and calibration photo `2345` show the front artwork more closely.
- **The shoes already do their job.** They are simplified, but both pairs are recognisable and roughly match `2335.webp`. Better ones would only show if you walked over and looked down.

## What to build

Keep the boxes' size, position and angle. Replace the vents, grey panel, dark band and tape with one flat picture per visible face.

| Face | Upper box: humidifier | Lower box: heater |
| --- | --- | --- |
| Front (local +Z) | White. Dark logo square top left, bold "Humidifier", grey photo top right, blue tank at right, three small pictures below | White. Black strip down the left with "life lux", orange bar under the heading, large black heater shape |
| Right side (local +X) | Dark brown with soft amber spots and a large white and blue humidifier | White with a black band across the top and a few small dark pictures |
| Top | White flap with the logo and name, upside down from the front | Mostly hidden. Black with a little orange |

Do the work in this order, so you can stop after any step and still have an improvement. Bake before you stop.

1. **Upper front and right side.** The front leads in Entry and Guitar. The side leads in Low.
2. **Lower front and right side.** Losing the plain brown is most of the gain.
3. **Upper top**, which shows in all three views.
4. **Optional:** one thin, slightly raised flap. It must touch the box or the floating-object test will fail.

Draw the big shapes, colours and headings, and suggest the small print with thin grey lines. I would draw these with the existing `texture()` helper instead of cropping the photos. The front of the upper box is only about 160 pixels wide in `2329.webp`, so a crop would look soft, as the cat pillow does now. It would also carry in the photo's dim light.

## Things to watch for

- **Use a separate `tile()` for each face**, as the cat pillow and framed portrait do. Don't give one box a list of six materials. `applyLayout()` drops the geometry groups that needs, and `signature()` expects one material per mesh.
- **Place each picture just clear of the box**, about 1–2 mm, and slightly smaller than the face so it stays inside the rounded edges.
- **Expect flat lighting until you bake.** Changing the number of meshes makes the room fall back to plain light. Use the `?samples=64` preview while working and a full bake at the end.
- **Bake again after later artwork changes.** `npm test` does not notice changes to drawn pictures.
- **Footprints and lighting proxies can stay as they are** if the boxes don't move or change size.

## How to tell it worked

Compare new Entry, Guitar and Low captures with the current ones at 1280 × 800.

- You can tell what both boxes are without zooming in.
- Low no longer shows a blank side.
- Text is the right way round, and nothing flickers or shows a gap at the edges as you move.
- TV and Hall look the same as before.

Then run `npm run bake`, `npm test` and `npm run build`, and walk around the cartons.

## If you'd rather do something else

**The blankets on the sofa are the runner-up.** The quilt, red blanket and teal throw look like stiff slabs, and at least one shows in four views. Convincing folds are harder to model, so the afternoon is less certain to end with a visible win.

**If you still want the shoes**, start with the brown pair. In `2335.webp` they are open moccasins with pale insoles and a tan bow, but the model gives them a closed dark top and three laces.

## What I checked

I looked at all five captures, the nine stills, seven of the calibration photos and the scene code. I did not run the room, tests or a bake, because this copy has no `package.json` or build scripts. The captures are my only evidence of how it looks now.
