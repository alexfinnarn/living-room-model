# Find the cause before the fix

The same wrong-looking picture can come from the camera, the shape, the material or the light. Run the test in the middle column before changing anything, and fix the first cause that fails in that order.

| What you see | Test that tells the causes apart | Likely cause |
| --- | --- | --- |
| An object is out of place in a matched view | Compare fixed things such as wall corners and door frames | Off together: camera or lens. Fixed things line up: the object |
| Seems to float | Measure the gap to what holds it, then look at its shadow | Real gap: position. No gap: missing or old shadow |
| Specks or jagged patches of light on a curved surface | Count its light map pieces, as `scene help pieces` shows | Many: the unwrapping. Few: layers that touch or cross |
| Dark flecks or a ragged line where layers meet | Hide one layer and look again | Gone: the two nearly touch. Still there: one folds through itself |

Once a camera is matched, leave it alone. Adjusting it to suit a new shape hides the error. If no test separates the causes, say what photo or measurement would.

A finished script or a passing test says nothing about how a scene looks. Open a fresh picture before writing that something looks right, and list what was not checked.
