# Find the cause before the fix

The same wrong-looking picture can come from the camera, the shape, the material or the light. Fixing the wrong one hides the mistake and makes the next one harder to find. Run the test in the middle column before changing anything.

| What you see | Test that tells the causes apart | Likely cause |
| --- | --- | --- |
| Everything is shifted or stretched the same way | Overlay fixed things such as wall corners and door frames | Off together: camera or lens. Fixed things line up: the object |
| One object is off while its neighbours fit | Look from a second recovered camera | Off in both: position or size. Off in one: depth, or the photo's camera |
| Right place, wrong outline | Render it in one flat color and count its parts | Missing or extra part, or wrong proportions |
| Looks fake but the outline fits | Render without textures, then without light | Flat untextured shape: missing form. Good shape: material |
| Wrong color or brightness | Compare several unrelated surfaces in the same area | All off the same way: light or exposure. One off: its material |
| Seems to float | Measure the gap to what holds it, then look at its shadow | Real gap: position. No gap: missing or old shadow |
| Bumps or folds do not show | Compare their width with the smallest visible detail, about three light map pixels or three screen pixels | Too fine, or the light has no direction |
| Cannot be seen at all | Check that it exists, has size, is in front of the camera and is not hidden. Then render with it on and off and compare | No difference between the two: it never reaches the picture |
| Got worse after a fix | Go back one step and make only half of that change | Two causes were changed at once |

Fix the first cause that fails, in the order camera, shape, material, light. Once a camera is matched, leave it alone. Adjusting it again to suit a new shape hides the error.

If no test separates the causes, the evidence is missing. Say what photo or measurement would settle it.

## Say only what was seen

A finished script, a passing test and a clean build say nothing about how a scene looks. Open a fresh render before writing that something looks right. Render the area again at a larger size rather than enlarging an old picture. For anything not looked at, write "not checked".
