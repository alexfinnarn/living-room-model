# Blockout

## Choose the kind of scene

| Need | Kind | Cost |
| --- | --- | --- |
| Move things, change light, walk, keep files small | Plain shapes built in code or Blender | Takes longest. Looks simple at first |
| The most lifelike copy of the room as it is | Gaussian splat or photo scan | Hard to edit, fixed light, large files, needs a separate shape for collision |
| Quick walls and sizes on a recent iPhone or iPad Pro | A RoomPlan scan as the starting shell | Simplified furniture. Confirm key sizes with a tape |
| A few hard shapes in an otherwise plain room | Generated or loaded meshes for those only | Hidden sides are invented. Size and contact need fixing |

These mix well. A scan can guide a hand-built model even when none of it ships.

## Inventory

One row for each object. Fill in the last two columns honestly, because they show what to ask for next.

| Column | Why it matters |
| --- | --- |
| Name and photos that show it | Finds objects seen from only one side |
| Parts, counted | Three drawers or four, five chair legs or four. Wrong counts are easy to miss once built |
| Held up by | Floor, wall, ceiling or another object. Sets the building order |
| Size and where it came from | Measured, worked out from a named photo, or guessed |
| What is hidden | The visible part is a minimum. An object may be larger than it looks, never smaller |

Count parts from an enlarged crop, and confirm in a second photo.

## Place objects

- Keep one placement record per object with its position, turn, size and support. Do not repeat the numbers elsewhere.
- Give the base of an object, not its centre, the height of whatever holds it.
- Apply real-world scale once. If a parent stretches one axis more than another, turned objects under it will skew, so cancel the stretch first.
- Use a plain box for anything uncertain, and name it as a stand-in.
- Seed any randomness so that two loads give the same picture.

## Movement and phones

Test on a real phone early if anyone will use one. An emulated phone finds layout mistakes, but not buttons that are hard to hit or a page that runs out of memory.

- Give touch controls for walking and looking. Make walking buttons at least 64 px and other buttons at least 44 px, and keep them clear of the screen's edges.
- Give every page in a project the same controls. Copy the direction of dragging and the keys from the page people already use, then try them.
- Holding a button must keep walking and must not select text or open a menu.
- Check upright and sideways. Sideways leaves little height, so put the controls in one row.

## Layout checks

Automate the first four. They catch mistakes that a picture hides.

1. **Support.** Everything touches the floor, a wall, the ceiling or another object that does.
2. **Overlap.** Solid objects do not pass through each other. List the exceptions, such as cushions.
3. **Size.** Measured objects match their measurements after all scaling is applied.
4. **Reach.** Every starting view is in open space and can be walked to. Doorways are wide enough to pass.
5. **Outline.** Render from each recovered camera and lay the outline over the photo.
6. **The photo kept out.** Compare it last. Differences here show how good the model really is.

A passing test can still measure the wrong thing. Look at the same spot in a render before trusting it.
