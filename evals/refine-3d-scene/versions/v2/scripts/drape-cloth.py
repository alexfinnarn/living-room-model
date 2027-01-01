"""Drop a sheet of cloth over a box in Blender and save the settled shape.

    blender -b --factory-startup --python-exit-code 1 -P drape-cloth.py -- out.json

A starting point to copy, tested with Blender 5.2.1. Replace the box with the
real supports and the sheet with the real pattern. Sizes are in metres.

The output has Y up, ready for Three.js: position and uv lists, and index with
three numbers per triangle. The run fails, and saves nothing, if the cloth is
still moving or has passed into the box.
"""

import json
import sys

import bpy

QUALITY = 20  # At 8 this sheet never came to rest. More damping made it worse.
GAP = 0.002  # Used by both cloth and box, so the cloth rests 4 mm above.
FRAMES, CHECK = 300, 25  # Compare the shape every 25 frames, up to 300.
STILL = 0.0005  # Settled once the typical point moves less than 0.5 mm.
BOX = (0.5, 0.5, 0.4)

out = sys.argv[sys.argv.index("--") + 1]
scene = bpy.context.scene
for thing in list(bpy.data.objects):
    bpy.data.objects.remove(thing)


def solid(size, location):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    body = bpy.context.object
    body.scale = size
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.modifier_add(type="COLLISION")
    body.collision.thickness_outer = GAP


solid(BOX, (0, 0, BOX[2] / 2))
solid((6, 6, 0.1), (0, 0, -0.05))  # The floor.
bpy.ops.mesh.primitive_grid_add(
    x_subdivisions=60, y_subdivisions=60, size=1, location=(0, 0, BOX[2] + 0.05)
)
cloth = bpy.context.object
bpy.ops.object.modifier_add(type="CLOTH")
solver = cloth.modifiers[-1]
solver.settings.quality = QUALITY
solver.settings.mass = 0.3
solver.collision_settings.collision_quality = 4
solver.collision_settings.distance_min = GAP
solver.collision_settings.use_self_collision = True
solver.collision_settings.self_distance_min = GAP
solver.point_cache.frame_end = scene.frame_end = FRAMES


def shape():
    ready = cloth.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return [cloth.matrix_world @ v.co for v in ready.data.vertices]


# Every frame depends on the one before, so none can be skipped.
last, settled = None, None
for frame in range(1, FRAMES + 1):
    scene.frame_set(frame)
    if frame % CHECK:
        continue
    points = shape()
    if last:
        moved = sorted((a - b).length for a, b in zip(points, last))
        print(f"Frame {frame}: typical point moved {1000 * moved[len(moved) // 2]:.2f} mm")
        if moved[len(moved) // 2] < STILL:
            settled = frame
            break
    last = points
if not settled:
    raise SystemExit("The cloth is still moving. Raise QUALITY before FRAMES.")
inside = sum(
    abs(p.x) < BOX[0] / 2 - 0.001 and abs(p.y) < BOX[1] / 2 - 0.001 and p.z < BOX[2]
    for p in points
)
if inside:
    raise SystemExit(f"{inside} points are inside the box.")

mesh = cloth.data
mesh.calc_loop_triangles()
uv = [[0, 0] for _ in mesh.vertices]
for loop in mesh.loops:
    uv[loop.vertex_index] = [round(c, 5) for c in mesh.uv_layers.active.data[loop.index].uv]
with open(out, "w") as file:
    json.dump(
        {
            "blender": bpy.app.version_string,
            "position": [round(c, 5) for p in points for c in (p.x, p.z, -p.y)],
            "uv": [c for pair in uv for c in pair],
            "index": [i for t in mesh.loop_triangles for i in t.vertices],
        },
        file,
    )
print(f"Settled at frame {settled}. Saved {len(points)} points to {out}")
