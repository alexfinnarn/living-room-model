import { readFile } from "node:fs/promises";
import { build } from "esbuild";
// The scene draws its textures on canvases, which Node does not have.
const nothing = () => {},
  context = new Proxy(
    {},
    { get: () => () => ({ addColorStop: nothing }), set: () => true },
  );
globalThis.document = {
  createElement: () => ({ getContext: () => context }),
  createElementNS: () => ({
    addEventListener: nothing,
    removeEventListener: nothing,
  }),
};
// `moved` changes entries of src/dimensions.js before the scene is built, such as
// { scratchingPost: { x: 1.7 } }. The file itself stays as it is.
export async function load(moved = {}) {
  const { outputFiles } = await build({
    stdin: {
      contents:
        'export * from "./src/scene.js"; export * from "./src/lightmap.js"; export * from "./src/quilt.js"; export { unwrapUVs } from "three/addons/utils/unwrapUVs.js"; export { sx, sz } from "./src/dimensions.js"; export * as T from "three"; export * as cats from "./src/cat-furniture.js"; export { MeshBVH } from "three-mesh-bvh";',
      resolveDir: ".",
    },
    bundle: true,
    write: false,
    format: "esm",
    target: "node22",
    plugins: [
      {
        name: "moved",
        setup({ onLoad }) {
          onLoad(
            { filter: /[\\/]src[\\/]dimensions\.js$/ },
            async ({ path }) => ({
              contents:
                (await readFile(path, "utf8")) +
                Object.entries(moved)
                  .map(
                    ([k, v]) => `\nObject.assign(${k}, ${JSON.stringify(v)});`,
                  )
                  .join(""),
            }),
          );
        },
      },
    ],
    loader: { ".jpg": "dataurl", ".bin": "binary" },
  });
  // A comment makes each copy of the scene a separate module.
  const code = outputFiles[0].text + "\n//" + Math.random();
  return import(
    "data:text/javascript;base64," + Buffer.from(code).toString("base64")
  );
}
