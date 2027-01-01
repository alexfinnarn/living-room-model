// Keep curved cloth in a few pieces when unwrapping it for a light map.

// Pieces per mesh, worst first. single counts pieces of only one triangle.
export function countPieces(atlas) {
  return atlas.meshes
    .map(({ mesh, faceCharts }) => {
      const faces = new Map();
      for (const chart of faceCharts)
        if (chart >= 0) faces.set(chart, (faces.get(chart) ?? 0) + 1);
      return {
        name: mesh.name || mesh.uuid,
        triangles: faceCharts.length,
        pieces: faces.size,
        single: [...faces.values()].filter((count) => count === 1).length,
      };
    })
    .sort((a, b) => b.pieces - a.pieces);
}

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
export const topic = {
  about: "Count light map pieces, and unwrap cloth flat to avoid specks",
  help: `light-pieces.mjs - keep curved cloth in a few light map pieces

For use with unwrapUVs from three/addons/utils/unwrapUVs.js. That starts a new
piece wherever a surface turns too far from the first triangle. Folded cloth can
end up in hundreds, each with slightly different light, which shows as specks or
jagged patches. Copy the file into the project if it becomes part of the build.

  import { countPieces, unwrapFlat } from "./light-pieces.mjs";
  const atlas = unwrapFlat(scene, unwrapUVs, { resolution: 2048 });
  console.table(countPieces(atlas));

Give each cloth geometry its shape before folding, as x, y, z for every point:
  geometry.userData.flat = [...];
Use the same units as its position attribute. Leave a gap between separate
panels, because points in the same place are joined.`,
};
