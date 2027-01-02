// Light the room by tracing rays and save the result to src/baked.
// Runs in a browser with WebGPU. Start it with npm run bake.
import * as T from "three/webgpu";
import { unwrapUVs } from "three/addons/utils/unwrapUVs.js";
import { LightMapper } from "three/addons/lighting/LightMapper.js";
import {
  RayTracedRadiosity,
  rayTracedRadiosityIrradiance,
} from "three/addons/lighting/RayTracedRadiosity.js";
import { scene, loading, bakeOnly, lit } from "../../src/scene.js";
import { packLayout, signature } from "../../src/lightmap.js";
import { denoise, spread } from "./filter.js";
import { unwrapFlat } from "./flat.js";
const query = new URLSearchParams(location.search),
  size = 2048,
  samples = +(query.get("samples") ?? 640),
  out = document.querySelector("output"),
  say = (text) => ((out.textContent = text), (window.bakeStatus = text));
const loaded = new Promise((done, fail) => {
  loading.onLoad = done;
  loading.onError = (url) => fail(Error("Could not load " + url));
});
async function save(name, body) {
  const r = await fetch("/save/" + name, { method: "POST", body });
  if (!r.ok) throw Error("Could not save " + name);
}
// The tracer reads one colour per material, so use the average of its image.
function average(map) {
  const c = new OffscreenCanvas(32, 32),
    g = c.getContext("2d"),
    sum = [0, 0, 0];
  g.drawImage(map.image, 0, 0, 32, 32);
  const { data } = g.getImageData(0, 0, 32, 32);
  for (let i = 0; i < data.length; i += 4)
    new T.Color()
      .setRGB(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255, "srgb")
      .toArray()
      .forEach((v, k) => (sum[k] += v / 1024));
  return new T.Color(...sum);
}
async function bake() {
  if (!navigator.gpu) throw Error("This browser has no WebGPU");
  await loaded;
  const start = performance.now(),
    before = signature(scene),
    originals = lit.map((m) => m.geometry.getAttribute("position").count);
  const renderer = new T.WebGPURenderer({
    requiredLimits: {
      maxBufferSize: 2 ** 28,
      maxStorageBufferBindingSize: 2 ** 27,
    },
  });
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) throw Error("WebGPU did not start");
  const idle = () => renderer.backend.device.queue.onSubmittedWorkDone();
  const lights = [];
  scene.traverse((o) => {
    if (o.isMesh && o.material.isMeshBasicMaterial) lights.push([o, o.parent]);
  });
  // Only lit surfaces need space in the light map.
  for (const [o] of lights) o.removeFromParent();
  const atlas = unwrapFlat(scene, unwrapUVs, { resolution: size, padding: 3 });
  for (const [o, parent] of lights) parent.add(o);
  if (!atlas) throw Error("The room does not fit the light map");
  const sources = new Map(atlas.meshes.map((m) => [m.mesh, m.sourceVertices]));
  scene.updateMatrixWorld(true);
  for (const o of bakeOnly) o.visible = true;
  const materials = new Set(
    [...lit, ...lights.map(([o]) => o)].map((o) => o.material),
  );
  for (const m of materials) {
    if (m.map) m.color.multiply(average(m.map));
    m.color.multiplyScalar(m.userData.power ?? 1);
    for (const k of ["r", "g", "b"])
      if (!m.isMeshBasicMaterial) m.color[k] = Math.min(m.color[k], 0.9);
  }
  // Small steps keep the GPU responsive. Large ones can lose the device.
  say("Tracing bounces…");
  const radiosity = new RayTracedRadiosity({
    rays: 2,
    bounces: 5,
    cacheSize: 1024,
    cacheSamples: 24,
  });
  radiosity.update(renderer, scene);
  await idle();
  const mapper = new LightMapper(
    renderer,
    size,
    rayTracedRadiosityIrradiance(radiosity),
    { guides: true },
  );
  mapper.addObjects(lit);
  while (mapper.samples < samples) {
    mapper.update(1);
    await idle();
    if (mapper.samples % 10 === 0) {
      say(`Tracing light, ${mapper.samples} of ${samples}`);
      await new Promise((r) => setTimeout(r));
    }
  }
  say("Cleaning up…");
  // There is no public way to read these back in three 0.188.
  const read = (target, i = 0) =>
    renderer.readRenderTargetPixelsAsync(target, 0, 0, size, size, i);
  const half = await read(mapper._renderTarget),
    position = await read(mapper._guides, 0),
    normalHalf = await read(mapper._guides, 1);
  const light = Float32Array.from(half, T.DataUtils.fromHalfFloat),
    normal = Float32Array.from(normalHalf, T.DataUtils.fromHalfFloat);
  if (light.length !== size * size * 4) throw Error("Unexpected row padding");
  const flipped = rowsFlipped(position);
  const clean = denoise(light, position, normal, size);
  // Store up to a high percentile. Only surfaces touching a bulb go beyond it.
  const values = [];
  for (let i = 0; i < clean.length; i += 4 * 7)
    if (position[i + 3] > 0)
      values.push(Math.max(clean[i], clean[i + 1], clean[i + 2]));
  values.sort((a, b) => a - b);
  const scale = +values[Math.floor(values.length * 0.998)].toFixed(3);
  spread(clean, position, size);
  const canvas = new OffscreenCanvas(size, size),
    g = canvas.getContext("2d"),
    image = g.createImageData(size, size);
  const encode = (v) => {
    v = Math.min(1, Math.max(0, v / scale));
    return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  };
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const a = 4 * ((flipped ? size - 1 - y : y) * size + x),
        b = 4 * (y * size + x);
      for (let k = 0; k < 3; k++) image.data[b + k] = encode(clean[a + k]);
      image.data[b + 3] = 255;
    }
  g.putImageData(image, 0, 0);
  const blob = await canvas.convertToBlob({
    type: "image/webp",
    quality: 0.92,
  });
  if (blob.type !== "image/webp") throw Error("This browser cannot write WebP");
  const layout = await packLayout(
    lit,
    originals,
    lit.map((m) => sources.get(m)),
  );
  await save("lightmap.webp", blob);
  await save("layout.bin", layout);
  await save("scene.json", JSON.stringify(before).replaceAll("],[", "],\n["));
  await save("lightmap.json", JSON.stringify({ scale, size, samples }) + "\n");
  const seconds = Math.round((performance.now() - start) / 1000);
  window.bakeResult = {
    seconds,
    scale,
    flipped,
    density: atlas.texelsPerUnit,
    image: blob.size,
    layout: layout.length,
    median: values[values.length >> 1],
  };
  await save("done", "");
  say(`Saved to src/baked in ${seconds} s. You can close this page.`);
}
// Compare one large surface with its stored positions to learn the row order.
function rowsFlipped(position) {
  let same = 0,
    other = 0;
  const p = new T.Vector3();
  for (const mesh of lit) {
    const { index, attributes } = mesh.geometry;
    for (let t = 0; t < index.count; t += 3) {
      p.set(0, 0, 0);
      let u = 0,
        v = 0;
      for (let k = 0; k < 3; k++) {
        const i = index.getX(t + k);
        p.add(new T.Vector3().fromBufferAttribute(attributes.position, i));
        u += attributes.uv1.getX(i) / 3;
        v += attributes.uv1.getY(i) / 3;
      }
      p.divideScalar(3).applyMatrix4(mesh.matrixWorld);
      const x = Math.floor(u * size),
        y = Math.floor(v * size);
      const near = (row) => {
        const a = 4 * (row * size + x);
        return (
          position[a + 3] > 0 &&
          Math.hypot(
            position[a] - p.x,
            position[a + 1] - p.y,
            position[a + 2] - p.z,
          ) < 0.02
        );
      };
      if (near(y)) same++;
      if (near(size - 1 - y)) other++;
    }
  }
  if (Math.max(same, other) < 1000)
    throw Error("Light map does not match the room");
  return other > same;
}
bake().catch((e) => {
  console.error(e);
  say("Failed: " + e.message);
});
