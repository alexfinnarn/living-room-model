# Working on the room

## Source and references

Edit src and tools/, then rebuild dist. Keep source video and additional calibration photographs out of version control unless explicitly authorized. Preserve the nine approved WebP stills in references/. Document measured dimensions separately from estimates in src/dimensions.js and README.md.

## Verification

Run npm test and npm run build after changes. For visual changes inspect all five views and test movement near moved objects. Keep collision footprints aligned with visible geometry, and preserve mesh creation order in src/scene/ (or re-bake src/baked/). Add regression tests for new dimensions, geometry constraints and interactions as the model grows. See README.md for units and axes.

## Ideas to try

src/cat-furniture.js holds furniture that does not exist yet. Keep it out of src/scene.js, which is baked. tests/cat.test.js sends a model cat up it. Change her abilities only with a source, and update docs/cat-furniture.md. docs/testing-with-model-users.md explains the approach.

## Playing as someone

src/play/ is the same in the shipping container project, so copy a change there and run both test suites. The thumbstick, icons, options and steering come from Slop New York (MIT). Keep src/play/LICENSE and the credits. The cat you play has the abilities of the model cat, and a test compares them. The person is 5 ft 9 in, as told by Alex. tests/play.test.js moves each of them through the room in the shapes the page uses, which differ from the plain scene once the baked light is attached.

## Shell

The shell on this Mac asks before cp, mv or rm replaces or deletes a file, and nobody sees the question in a script. For files you made, use `command cp -f`, `command mv -f` or `command rm -f`. Use `>|` to replace a file with output.
