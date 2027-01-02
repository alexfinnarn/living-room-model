---
name: refine-3d-scene
description: Improve an existing 3D scene or blockout against photos or other references. Choose which object deserves work, measure it from photos, pick between hand-shaped geometry, Blender cloth simulation, generated or loaded assets, better materials, baked light and depth-based views, then test the change and decide whether to keep it. Use when someone wants a room, set or model to look closer to the real thing, asks whether an object is good enough, or compares renders with reference photos. To create a scene from scratch, use build-3d-scene.
---

# Refine a 3D scene

Work at the scale the viewer actually sees. Follow the project's units, asset permissions, build process and verification rules. Keep the project backlog and measurements outside this skill.

## Use the supplied tool

`node scripts/scene.mjs help`, run with the path to this skill's folder, lists commands that take pictures, test walks, wait for light bakes, measure from photos, flatten walls to scale, save stills from video, straighten patterns and let cloth settle. Do not pipe a slow one through `tail`, which hides its progress. `help <command>` gives the input format and an example. In this skill, `scene` is short for that command. Check it before writing a helper of your own. If a command fails or does not fit, say so in your report, so that it can be fixed.

## Choose the pass

1. **Establish the blockout.** Find the coordinate system, parent transforms, reference dimensions, walkable space, supports, camera presets and lighting inputs. Separate measured facts, visible features and inferred geometry. With an existing scene, reuse its working approximations. Check which photos agree with each other. Things move between sessions, and a daylight photo can contradict a scene lit for night. Pick one arrangement and light as the target, and say which photos you set aside.
2. **Review from the viewer's path.** Match a reference to a repeatable camera and capture the current result with `scene shoot`. Check a second angle or walk past the object. Rank gaps by visibility during ordinary use, effect on recognition or movement, evidence and effort. Compute visibility with `scene share` rather than guessing. If the user picked an object, rank improvements within that object. If they only floated an idea, say so when something else would show more. Name one visible defect and how to tell when it is fixed.
3. **Check structure, then size, then surface.** Compare the number and arrangement of parts, then sizes using [photos and measurements](references/evidence.md). Leave surface detail until both are right, because later work cannot hide an early mistake. When the cause is unclear, use [find the cause](references/diagnose.md) before changing anything.
4. **Choose a representation.** Consult [modeling choices](references/modeling.md) for alternatives, including when to leave an object alone. For a view through a fixed opening, use [depth-based view synthesis](references/view-synthesis.md) to compare parallax, geometry and handoff options. Decide separately how to make it and when to compute it. For review or planning requests, deliver a ranked recommendation, uncertainties, the evidence that would settle them and a testable next step. Stop before modifying scene assets.
5. **Run a focused experiment.** For implementation, preserve a reproducible baseline. Keep placement and dimensions shared between rough and refined versions. Change one cause at a time. Say beforehand what result would make you keep the simpler version. Follow [modeling choices](references/modeling.md) for generation and integration. Rebuild dependent data including lightmaps when affected. After replacing or reshaping something, check its neighbours, because the old shape may have hidden a gap or an overlap.
6. **Decide and hand off.** Use [comparison protocol](references/comparison.md) for matched views, movement checks, cost measurements and the decision record. Keep the simplest version that meets the visual goal and project constraints. Record an inconclusive result if evidence is missing. Suggest the next pass within scope.

[Research notes](references/research.md) list where the less obvious advice comes from, how strong the evidence is and which tools were checked.

When improving this skill, extract a transferable decision from a demonstrated failure or repeated task. Recheck it on a contrasting object where the right choice differs. Leave project names, local commands and measured timings in the project's own plan.
