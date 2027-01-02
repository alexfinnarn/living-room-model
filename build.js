import { build, context } from "esbuild";
import { readFile, mkdir, writeFile } from "node:fs/promises";
const dev = process.argv.includes("--dev");
// Each page becomes one file that opens offline.
const pages = [
  { entry: "src/room.js", html: "src/index.html", out: "Living-Room.html" },
  {
    entry: "src/container/main.js",
    html: "src/container/index.html",
    out: "Container.html",
  },
];
const options = {
  bundle: true,
  loader: { ".jpg": "dataurl", ".webp": "dataurl", ".bin": "binary" },
  format: "iife",
  legalComments: "inline",
  minify: !dev,
};
if (dev) {
  const ctx = await context({
    ...options,
    write: false,
    entryPoints: [
      { in: pages[0].entry, out: "app" },
      { in: pages[1].entry, out: "container/app" },
    ],
    outdir: "src",
    sourcemap: "inline",
  });
  await ctx.watch();
  const { port } = await ctx.serve({
    host: "127.0.0.1",
    port: 5173,
    servedir: "src",
  });
  console.log("Room ready at http://127.0.0.1:" + port);
  console.log(`Container ready at http://127.0.0.1:${port}/container/`);
} else {
  const license = await readFile("node_modules/three/LICENSE", "utf8");
  await mkdir("dist", { recursive: true });
  await Promise.all(
    pages.map(async ({ entry, html, out }) => {
      const result = await build({
        ...options,
        entryPoints: [entry],
        write: false,
      });
      const page = await readFile(html, "utf8");
      const inline =
        "<script>/*" +
        license +
        "*/\n" +
        result.outputFiles[0].text +
        "</script>";
      const output = page.replace(
        /<script src="app.js"><\/script>/,
        () => inline,
      );
      if (output === page) throw Error("Missing script tag in " + html);
      await writeFile("dist/" + out, output);
    }),
  );
}
