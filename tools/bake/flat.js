// Curved cloth unwraps into many small light map pieces, and each gets slightly
// different light. Shapes that carry userData.flat are unwrapped from that instead,
// which gives x, y and z for every point before it was folded.

// Lay marked cloth flat, unwrap everything, then fold the cloth again.
export function unwrapFlat(root, unwrapUVs, options) {
  const folded = new Map();
  root.traverse((mesh) => {
    const flat = mesh.isMesh && mesh.geometry.userData.flat;
    if (!flat) return;
    const position = mesh.geometry.getAttribute("position");
    if (flat.length !== position.count * 3)
      throw Error("The flat shape needs one point for each point of the cloth");
    folded.set(mesh, position);
    const laid = position.clone();
    for (let i = 0; i < position.count; i++)
      laid.setXYZ(i, flat[3 * i], flat[3 * i + 1], flat[3 * i + 2]);
    // The same geometry can be used by another mesh, so change a copy.
    mesh.geometry = mesh.geometry.clone().setAttribute("position", laid);
  });
  const atlas = unwrapUVs(root, options);
  if (!atlas) {
    for (const [mesh, position] of folded)
      mesh.geometry.setAttribute("position", position);
    return atlas;
  }
  for (const { mesh, sourceVertices } of atlas.meshes) {
    const from = folded.get(mesh);
    if (!from) continue;
    const to = mesh.geometry.getAttribute("position");
    sourceVertices.forEach((v, i) =>
      to.setXYZ(i, from.getX(v), from.getY(v), from.getZ(v)),
    );
    to.needsUpdate = true;
    mesh.geometry.computeBoundingBox();
    mesh.geometry.computeBoundingSphere();
  }
  return atlas;
}
