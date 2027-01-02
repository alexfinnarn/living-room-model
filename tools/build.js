import { build, context } from "esbuild";
import { readFile, mkdir, writeFile } from "node:fs/promises";
const dev = process.argv.includes("--dev");
const options = {
  entryPoints: ["src/room.js"],
  bundle: true,
  loader: {
    ...{ ".jpg": "dataurl", ".webp": "dataurl", ".bin": "binary" },
    ...{ ".css": "text", ".html": "text" },
  },
  format: "iife",
  legalComments: "inline",
  minify: !dev,
};
if (dev) {
  const ctx = await context({
    ...options,
    write: false,
    outfile: "src/app.js",
    sourcemap: "inline",
  });
  await ctx.watch();
  const { port } = await ctx.serve({
    host: "127.0.0.1",
    port: 5173,
    servedir: "src",
  });
  console.log("Room ready at http://127.0.0.1:" + port);
} else {
  const result = await build({ ...options, write: false });
  const html = await readFile("src/index.html", "utf8");
  const license = await readFile("node_modules/three/LICENSE", "utf8");
  const inline =
    "<script>/*" + license + "*/\n" + result.outputFiles[0].text + "</script>";
  const output = html.replace(/<script src="app.js"><\/script>/, () => inline);
  if (output === html) throw Error("Missing script tag in template");
  await mkdir("dist", { recursive: true });
  await writeFile("dist/Living-Room.html", output);
}
