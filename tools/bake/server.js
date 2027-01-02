// Serve the light bake on loopback and save what it sends back.
import { build } from "esbuild";
import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
const port = 5174,
  origin = "http://127.0.0.1:" + port,
  names = ["lightmap.webp", "layout.bin", "scene.json", "lightmap.json"],
  received = new Map();
const { outputFiles } = await build({
  entryPoints: ["tools/bake/bake.js"],
  bundle: true,
  loader: { ".jpg": "dataurl", ".bin": "binary" },
  format: "iife",
  write: false,
});
const html = await readFile("tools/bake/index.html");
const server = createServer(async (req, res) => {
  const path = new URL(req.url, origin).pathname,
    end = (code, body = "", type = "text/plain") =>
      res.writeHead(code, { "content-type": type }).end(body);
  if (req.method === "GET" && path === "/") return end(200, html, "text/html");
  if (req.method === "GET" && path === "/app.js")
    return end(200, outputFiles[0].contents, "text/javascript");
  const name = path.replace("/save/", "");
  if (req.method !== "POST" || req.headers.origin !== origin) return end(404);
  if (names.includes(name)) {
    const parts = [];
    for await (const part of req) parts.push(part);
    received.set(name, Buffer.concat(parts));
    return end(200);
  }
  if (name !== "done" || received.size !== names.length) return end(404);
  // Write nothing until the whole result has arrived.
  await mkdir("src/baked", { recursive: true });
  for (const [file, body] of received)
    await writeFile("src/baked/" + file, body);
  end(200);
  console.log(
    "Saved the light to src/baked. Now run npm test and npm run build.",
  );
  server.close();
  server.closeAllConnections();
});
server.listen(port, "127.0.0.1", () =>
  console.log("Open " + origin + " in a browser with WebGPU, such as Chrome."),
);
