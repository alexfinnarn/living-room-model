# Working on the room

## Source and references

Edit src and build.js, then rebuild dist. Keep source video and additional calibration photographs out of version control unless explicitly authorized. Preserve the nine approved WebP stills in references/. Document measured dimensions separately from estimates in src/dimensions.js and README.md.

## Verification

Run npm test and npm run build after changes. For visual changes inspect all five views and test movement near moved objects. Keep collision footprints and SDF lighting proxies aligned with visible geometry. Add regression tests for new dimensions, geometry constraints and interactions as the model grows. See README.md for units and axes.
