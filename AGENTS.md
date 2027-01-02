# Working on the room

## Source and references

Edit src and build.js, then rebuild dist. Keep source video and additional calibration photographs out of version control unless explicitly authorized. Preserve the nine approved WebP stills in references/. Document measured dimensions separately from estimates in src/dimensions.js and README.md, and for the container in src/container/dimensions.js and docs/container.md.

## Verification

Run npm test and npm run build after changes. For visual changes inspect all five views and test movement near moved objects. Keep collision footprints aligned with visible geometry, and preserve mesh creation order in src/scene/ (or re-bake src/baked/). Add regression tests for new dimensions, geometry constraints and interactions as the model grows. See README.md for units and axes.

## Shell

The shell on this Mac asks before cp, mv or rm replaces or deletes a file, and nobody sees the question in a script. For files you made, use `command cp -f`, `command mv -f` or `command rm -f`. Use `>|` to replace a file with output.
