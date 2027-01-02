---
name: build-3d-scene
description: Build an editable, explorable 3D scene of a real place from photos, video, scans and a few measurements, indoors or outdoors. Covers what to capture, recovering cameras and real scale, the shell, an inventory of objects and what supports them, plain blockout shapes, layout checks, then materials, light and movement, plus ground and sun, free ready-made assets and trying out changes. Use when someone wants to model or recreate a room, home, building, yard, set or space, start a digital copy or digital twin from pictures, see what a remodel, new siding or conversion would look like, or add a new room to an existing scene. To improve objects in a scene that already works, use refine-3d-scene.
---

# Build a 3D scene

Aim for a complete, correctly sized place made of plain shapes. Detail comes later, one object at a time, with refine-3d-scene. Getting size and layout right first matters because every later step depends on them.

Follow the project's units, asset permissions and verification rules. Photos of a home or its land are private, so keep them local unless the user says otherwise.

## Use the supplied tool

`node scripts/scene.mjs help`, run with the path to this skill's folder, lists commands that take pictures, test walks, wait for light bakes, measure from photos, flatten walls to scale, save stills from video, straighten patterns and let cloth settle. Do not pipe a slow one through `tail`, which hides its progress. `help <command>` gives the input format and an example. In this skill, `scene` is short for that command. Check it before writing a helper of your own. If a command fails or does not fit, say so in your report, so that it can be fixed.

## Work in order

1. **Agree on the purpose.** Find out how people will view it, on what devices, whether they can walk, what has to be accurate, whether it must work offline and how large a download is acceptable. If they want to compare changes, read [try options](references/options.md) now, because it affects how the model is built. Use the table in [blockout](references/blockout.md#choose-the-kind-of-scene) to confirm that an editable model is the right kind. A scan may suit someone who only wants a likeness.
2. **Gather evidence.** Use [photos and measurements](references/evidence.md). List which photos show each wall and object, and which conflict. Ask for the width, length and height, one door or window, and the sizes of the largest objects. For a building or yard, use the longer list in [outdoors](references/outdoors.md). Continue with labeled guesses if the user cannot measure now.
3. **Set the frame.** Choose metres, an origin, the up axis and which wall each axis follows. Record it once. Build the floor or ground, walls, ceiling or roof, doors and windows from measurements.
4. **Recover the cameras.** Solve a camera for a few photos that together show every wall. Overlay the shell on each one. Fix the shell or the camera until corners and openings line up. Keep one photo out, and use it only to check the result. Once a camera fits, `scene flatten` redraws each wall to scale, which gives the sizes and positions on it and a picture for its surface.
5. **List the objects.** Before modeling, write the [inventory](references/blockout.md#inventory) with part counts, what holds each object up, and whether each size is measured, worked out or guessed.
6. **Block it out.** Place large things before small ones and supports before what they hold. Use plain shapes with the right number of parts. Give each object one placement record that the picture, collision and lighting all share.
7. **Check the layout.** Set up `scene shoot` and `scene walk` for pictures and test walks. Run the [layout checks](references/blockout.md#layout-checks), then compare against the photo you kept out. Do not start materials until this passes.
8. **Add materials, then light, then movement.** Match one photo's lighting. Judge each stage from the same cameras. Set exposure once and leave it. Before making plants, ground, sky or common surfaces yourself, look at [ready-made assets](references/assets.md). For sun and sky, see [outdoors](references/outdoors.md#sun-and-sky). Try [movement on a phone](references/blockout.md#movement-and-phones) as soon as walking works. `scene straighten` turns a pattern in a photo into a texture. If curved cloth shows specks after a light bake, see `scene help pieces`.
9. **Hand over.** Save the camera views, the inventory, what is still guessed, and the few things that would most improve it. Those are the starting point for refine-3d-scene.

Set a limit on rounds for each stage, such as five for shape and two or three for the others. Keep the best attempt, not the last. If a stage will not settle, look for a mistake in an earlier one before adjusting this one again. [Find the cause](references/diagnose.md) has a test for each common symptom.

For a plan or review, stop after step 5 and give the inventory, the missing evidence and the first thing to build.

[Research notes](references/research.md) list where this advice comes from, how strong the evidence is and which tools were checked.
