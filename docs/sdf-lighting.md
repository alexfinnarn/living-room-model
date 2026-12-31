# Signed distance fields in this room

> **No longer used for drawing.** [Baked light](fidelity-techniques.md#1-light-the-room-by-tracing-rays) replaced the masks and radial patches described here. [lighting.js](../src/lighting.js) and its tests remain as a coarse solid model of the furniture. `mask()` has been removed from room.js, so its links below describe earlier code.

The original forest experiment marched camera rays through a WGSL distance field. In this room Three.js rasterizes the visible meshes. JavaScript marches **lighting rays** through a small set of invisible boxes once at startup. A chair can therefore have a detailed mesh, a coarse lighting shape and a separate walking boundary.

## Follow one floor sample

1. [mask() in room.js](../src/room.js) visits pixel centres on a 256 × 220 floor texture and four 256 × 128 wall textures. That is 187,392 sample locations. The floor samples sit 12 mm above the floor. For walls, parent position and rotation map each sample into room coordinates.
2. [distance() in lighting.js](../src/lighting.js) finds the smallest signed distance to a furniture proxy. Negative means inside, zero means on the boundary, positive means outside.
3. A proximity term darkens the surface near a proxy. Another term darkens the room edges. A ray toward the main lamp estimates additional shadow.
4. The resulting alpha is written into a dark brown texture, blurred by two pixels and displayed on a transparent plane just above the receiving surface. The plane does not write depth. Moving the camera reuses the texture.

The bake happens on page load. Changing a light or moving furniture at runtime would leave the old shadows in place until the affected masks are rebuilt.

## Box distance

Each entry in `solids` holds a centre and **half extents** in the order X, Y, Z. For point p, centre c and half extents b, evaluate the following component-wise.

```text
q = (abs(p - c) - b) * [sx, 1, sz]
outside = length(max(q, 0))
inside  = min(max(q.x, q.y, q.z), 0)
d = outside + inside
```

Scaling before the Euclidean length keeps distances in metres even along diagonals. Outside, only axes beyond the box contribute. Inside, the least negative component gives the distance to the nearest face. The implementation skips a box when its largest component already exceeds the best result and caps the search at 10 m.

For the long sectional proxy the centre is `[0.68, 0.44, -1.68]` and half extents are `[1.67, 0.44, 0.49]`. At the same X and Y, the front face lies at Z = −1.19. Moving another 0.10 plan units toward the TV produces about 0.090 m of clearance from that box. The [tests](../tests/lighting.test.js) check the sign and face position.

Taking the minimum across boxes implements union. The distance is useful for stepping through free space. It can underestimate the depth inside overlapping solids. Subtraction, smooth unions and repeated domains from the forest experiment are unnecessary for this box list.

## Lamp visibility and contact shading

The ray starts 0.024 m along the segment to the main point light. At each of up to 18 steps, s is distance travelled in metres, h is clearance in metres, and s divided by segment length gives the interpolation fraction in plan space.

```text
visibility = min(visibility, 4 * h / s)
s += max(0.014, h)
```

A close pass reduces visibility. The minimum step bounds work but can skip thin obstacles. The finite step count can also stop a ray before it reaches the lamp. This is a soft-shadow approximation with an artistic softness factor of 4.

**Known inconsistency in the current code.** The ordinary return value is 1 − visibility, a shadow amount. When h falls below 0.003 m, the early return is zero. The caller interprets zero as no lamp shadow, so a direct hit can appear brighter than a near miss. The existing bounds test accepts both outcomes. [Plan 01](../plans/01-lighting-tests.md) specifies a regression case before changing this behaviour.

The mask combines distance d, edge gap g and the returned shadow amount S.

```text
A = 0.51 exp(-5.3 max(d, 0)) + 0.25 exp(-6 max(g, 0))
alpha = 1 - (1 - A) (1 - 0.255 S)
```

A is a contact-darkening heuristic. It does not integrate hemispherical visibility or indirect light. The edge term currently mixes horizontal plan units with vertical metres. Only the floor and walls receive these masks. Separate radial patches beneath furniture can still darken a floor even when S is zero.

## Debugging a suspicious shadow

- A shadow left behind after a move usually indicates stale proxy coordinates. Check the parent transform first.
- A floating object may have an incorrect bottom height, a missing proxy or a coarse mask. Compare the bottom of the mesh with centre Y minus half-height.
- To isolate the lamp contribution, temporarily set its 0.255 weight to zero and reload at the same camera preset. Restore the weight afterward.
- If an image retains glare when a lamp changes, inspect its source JPEG and material before tuning the distance field.
