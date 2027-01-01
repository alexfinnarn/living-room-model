# Photos and measurements

A photo shows shape and arrangement. It does not show size until something in it has a known one. Mark every number as measured, worked out from a photo, or guessed.

## Measure from a photo

[measure-photo.mjs](../scripts/measure-photo.mjs) finds where a photo was taken from, using points whose real positions are known. It then measures other things in the same photo. It needs only Node, and the format is at the top of the file.

1. **Pick a reference** with a known size and sharp corners, such as a screen, door, window or sizing stick. Four corners of one flat rectangle are enough to start. A known point well off that plane makes the answer much firmer.
2. **Pick pixels from enlarged crops** with a grid drawn over them. A pixel of error at each corner adds up.
3. **Hold back one known point** as a check. A small fit error only says the numbers agree with each other.
4. **State the depth you assume.** A measurement needs the plane it lies on. Repeat it with that plane moved nearer and farther by what you are unsure of. This can matter more than the pixel error, which is all that the printed range covers.
5. **Confirm in a second photo** or against another known size before changing the model. Two people using the same photo and the same assumption will agree and can both be wrong.

Use an uncropped original. Photos that were cropped, straightened or taken with a wide lens break the script's assumptions. If the lens is unknown and the reference is small, [GeoCalib](https://github.com/cvg/GeoCalib) can estimate it from the picture. For many overlapping photos, use COLMAP instead of solving each one.

The script prints the camera in Three.js terms. Rendering the scene from that camera gives a matched view, which is the fairest comparison with the photo.

## Ask for better evidence

Ask for the few things that would change a decision, and say which decision. A tape measure settles a single size better than any photo.

- **One session.** Same arrangement, same light, nothing moved. Match the light the scene is meant to have.
- **Original files.** Messaging apps and exports often remove the lens data and shrink the picture.
- **Matched views.** Give the photographer the scene's camera positions as distances from two walls and a lens height. Hold the camera level with the normal lens, then take a second shot aimed at the subject.
- **Each object.** Front, both 45° angles and one from above. Take the same shot with and without a scale in it.
- **Sizing sticks.** A stick with bands every 10 cm must touch the object, because one nearer or farther away gives the wrong scale. Stand one upright and lay one along the front edge. Measure the stick itself.
- **Video.** Useful for depth, hidden sides and how objects line up. Walk slowly sideways at two heights with focus and exposure locked. Turning on the spot shows almost no depth. Pull out sharp frames, because blur hides edges.
- **For camera recovery with COLMAP.** Every object should appear in at least three overlapping pictures taken from different places. Blank walls, mirrors, shiny surfaces and bright windows give it little to hold on to.

Keep private photos and anything made from them wherever the project says they belong.
