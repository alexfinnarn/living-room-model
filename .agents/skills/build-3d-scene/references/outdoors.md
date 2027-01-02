# Outdoors

A building has an outside to walk around, ground that is not flat and a light that moves. The order of work is the same. This covers what differs.

## What to ask for

Do this before the visit, because going back may be costly. Add to the list in [photos and measurements](evidence.md).

- **Sizes by tape.** Length, width and height outside, door openings, and the inside if anyone will enter or cut through a wall. A building measured this way is its own ruler, so its corners can be the known points for `scene measure`.
- **Repeats.** Depth, spacing and number of ribs, boards or panels on each side. Lay a straight board across them and measure down. Anything fixed to the wall later depends on this.
- **Ground.** The gap or height at each corner, measured from one level line. Ground is rarely level, and doors, ramps and fences depend on it.
- **Eight photos around it.** Each side straight on, from about as far back as the side is long, and each corner with two sides and the full height in view. Repeat with sizing sticks touching the surface.
- **Close-ups.** Joints, hinges, vents, labels, damage, and what it stands on.
- **Surroundings.** Look out from each side. Measure to the nearest fence, tree or building.
- **Two kinds of light.** Cloudy for true color, with plain white paper in one picture. One sunny picture with the time noted, for the direction of the sun.
- **Video.** Walk all the way around, sideways, facing it.
- **Which way it faces.** Take the heading from a map. A phone compass is unreliable beside steel.

If time is short, get the outside sizes, the repeats and the eight photos.

Standard sizes, such as those of a shipping container, are good for a first stand-in and for catching a misread tape. Mark them as guesses until measured.

The place itself may be private. Keep its coordinates out of the project, and remove location data from any photo that will be shared.

## Ground

Model the ground from the corner heights, and rest the building on its real supports. Blocks, a slope or a gap underneath are part of how it looks.

Detail falls away with distance. Near the building use a real surface with grass and stones on it. Farther off use the surface alone, then a low row of trees or a sky picture. Hide the edge of the ground behind a rise, a hedge or light haze. Haze that reaches the subject spoils its colors.

Hide the line where a wall meets the ground with grass, soil or stones, as in the photos. Keep plants out of doors and paths.

Collision follows the same ground. Test a walk all the way around, up each step or ramp, and out to the edge, where something visible should stop the viewer.

## Sun and sky

- Work out the sun's direction from the place, date, time and heading. Then check it against a shadow in the sunny photo. If they disagree, suspect the heading first.
- Use one directional light for the sun, and the sky for everything else. Fit the shadow area closely around the subject. Spread over a field, it turns shadows into blocks.
- A sky picture already has a sun in it. Turn the sky until its sun matches the light, and turn the background and the lighting together. In Three.js these are `backgroundRotation` and `environmentRotation`.
- A small sky picture is enough for light. If the background looks soft, use a larger ordinary picture for that alone.
- Without a picture, Three.js has a computed sky, `SkyMesh` for WebGPU and `Sky` for WebGL. Render it into an environment map so that it lights the scene too.
- Balance the two before setting exposure. Compare a sunlit side with a shaded one, and match the difference in the sunny photo. In a trial, the computed sky at full strength washed out the colors and hid the shadows between siding boards. Turning `environmentIntensity` down to about a quarter brought them back.
- Keep a strongly blue sky as the background only, and light the scene with a cloudy or paler one. In one build the blue sky turned every shaded wall blue.
- Make walls block the sun from both sides. Thin walls often have only an outside face, and sunlight then passes through them onto the floor inside. In Three.js set `shadowSide` to `DoubleSide`, then look inside with the sun on.
- A light bake suits a building that will not change under a fixed sun. If the sun moves or parts are swapped, use live shadows.

Judge colors under the cloudy light as well. Low sun makes every wall look warm.
