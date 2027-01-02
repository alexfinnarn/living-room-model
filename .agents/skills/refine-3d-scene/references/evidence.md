# Photos and measurements

A photo shows shape and arrangement. It does not show size until something in it has a known one. Mark every number as measured, worked out from a photo, or guessed.

## Measure from a photo

`scene measure` finds where a photo was taken from, using points whose real positions are known. It then measures other things in the same photo and works out where they stand. `scene help measure` has the format.

1. **Pick a reference** with a known size and sharp corners, such as a screen, door, window or sizing stick. Four corners of one flat rectangle are enough to start. A known point well off that plane makes the answer much firmer. Known means measured on the real thing. A position read from the model may be the very mistake you are looking for. Where a corner is hidden, use an edge that runs between two known places. If another photo from the same camera and zoom already gave the lens, pass it as `focal`. Three points and an edge are then enough.
2. **Pick pixels from enlarged crops** with a grid drawn over them. A pixel of error at each corner adds up.
3. **Hold back one known point** as a check. A small fit error only says the numbers agree with each other.
4. **State the depth you assume.** A measurement needs the plane it lies on. Repeat it with that plane moved nearer and farther by what you are unsure of. This can matter more than the pixel error, which is all that the printed range covers.
5. **Place objects from where they touch.** Use `place` with the pixels where feet meet the floor, or where an item meets its shelf. If the base is hidden, use its top and a plane at its known height. Look at the printed range. A surface seen nearly edge-on gives a poor distance.
6. **Confirm in a second photo** or against another known size before changing the model. Two people using the same photo and the same assumption will agree and can both be wrong.

Use an uncropped original. Photos that were cropped, straightened or taken with a wide lens break the script's assumptions. If the lens is unknown and the reference is small, [GeoCalib](https://github.com/cvg/GeoCalib) can estimate it from the picture. For many overlapping photos, use COLMAP instead of solving each one.

It prints the camera in Three.js terms. Give that camera to `scene shoot` for a matched view, which is the fairest comparison with the photo.

## Read a whole wall at once

`scene flatten` takes the same file as `scene measure` and redraws a wall, floor or roof straight on and to scale. Ask for a `grid` to read positions off it, and leave the grid out to use the picture as a texture. This is quicker than measuring one thing at a time, and mistakes are easy to see.

- **Look for leaning.** If posts or ridges that stand upright lean in the result, the camera is slightly off, even when the fit error looked fine. Add a known point where they lean most, usually the far end.
- **Use the near end.** The far end of a long wall has few pixels. Flatten a photo from each end and take each half from the nearer one.
- **Mind what stands out.** A door frame or window box on the wall shifts away from the camera and looks too large, in opposite directions from each end. Move the surface outward until both pictures put it in the same place. That gives its true position and how far it stands out.
- **Clean it before using it as a texture.** Remove anything the model already has as a shape, such as the door, or it will show twice.

## Ask for better evidence

Ask for the few things that would change a decision, and say which decision. A tape measure settles a single size better than any photo.

- **One session.** Same arrangement, same light, nothing moved. Match the light the scene is meant to have.
- **Original files.** Messaging apps and exports often remove the lens data and shrink the picture.
- **Matched views.** Give the photographer the scene's camera positions as distances from two walls and a lens height. Hold the camera level with the normal lens, then take a second shot aimed at the subject.
- **Each object.** Front, both 45° angles and one from above. Take the same shot with and without a scale in it.
- **Sizing sticks.** A stick with bands every 10 cm must touch the object, because one nearer or farther away gives the wrong scale. Stand one upright and lay one along the front edge. Measure the stick itself.
- **Video.** Useful for depth, hidden sides and how objects line up. Walk slowly sideways at two heights with focus and exposure locked. Turning on the spot shows almost no depth. It can still give the lens and the direction of each frame, and a floor or wall at a known height then gives sizes. `scene frames` saves the sharpest still from each part of it. Look at a dozen first. Frames are smaller than photos, so use them to see what is there and photos to measure.
- **For camera recovery with COLMAP.** Every object should appear in at least three overlapping pictures taken from different places. Blank walls, mirrors, shiny surfaces and bright windows give it little to hold on to.

Keep private photos and anything made from them wherever the project says they belong.
